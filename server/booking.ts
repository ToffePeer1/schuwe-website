// POST /api/booking: validates a booking request and mails it to the owners through Resend.
// Written against the web-standard Request/Response: it runs in the Cloudflare Worker (worker/index.ts)
// and in the Vite dev server (vite.config.ts).
import { MIN_FILL_MS, validateBooking, isUpcoming, type Booking, type FieldErrors } from '../src/booking/schema.ts';
import { ipKey } from './ip.ts';

/** Dates are about parties in the Netherlands, whatever the server's own time zone. */
const TIME_ZONE = 'Europe/Amsterdam';

export interface BookingEnv {
  RESEND_API_KEY?: string;
  BOOKING_TO_EMAILS?: string;
  BOOKING_FROM_EMAIL?: string;
  /** "1": validate and log, but send nothing. Only for development and previews. */
  BOOKING_DRY_RUN?: string;
}

export interface BookingResponse {
  success: boolean;
  error?: string;
  errors?: FieldErrors;
  dryRun?: boolean;
}

export interface Mail {
  from: string;
  to: string[];
  /** Only when the customer gave an email address; otherwise they left a phone number. */
  reply_to?: string;
  subject: string;
  text: string;
  html: string;
}

export type SendMail = (mail: Mail, apiKey: string) => Promise<void>;
export type Logger = (message: string, detail?: unknown, level?: 'info' | 'error') => void;

export interface HandlerOptions {
  env: BookingEnv;
  /** The visitor's address as Cloudflare reports it (CF-Connecting-IP), passed in by the Worker. */
  clientIp?: string;
  sendMail?: SendMail;
  now?: () => number;
  log?: Logger;
  limits?: Limits;
}

export interface Limits {
  /** Per visitor address (IPv6 per /64). */
  perClient: RateLimiter;
  /** For the whole site, so a botnet cannot flood the owners or burn the mail quota. */
  perHour: RateLimiter;
  perDay: RateLimiter;
}

function createLimits(): Limits {
  return {
    perClient: new RateLimiter(5, 60 * 60 * 1000),
    perHour: new RateLimiter(30, 60 * 60 * 1000),
    perDay: new RateLimiter(100, 24 * 60 * 60 * 1000),
  };
}

const MAX_BODY_BYTES = 10_000;
const RESEND_URL = 'https://api.resend.com/emails';

// --- rate limiting --------------------------------------------------------------------------------
// In memory, so per Worker instance: a best-effort cap on top of Cloudflare's burst limit (worker/index.ts).
export class RateLimiter {
  private readonly hits = new Map<string, number[]>();
  private lastPrune = 0;

  constructor(
    private readonly limit = 5,
    private readonly windowMs = 60 * 60 * 1000,
  ) {}

  /** True while the key is under its limit. Does not record anything. */
  check(key: string, now: number): boolean {
    return (this.hits.get(key) ?? []).filter((t) => now - t < this.windowMs).length < this.limit;
  }

  /** Records a hit for the key. */
  record(key: string, now: number): void {
    const recent = (this.hits.get(key) ?? []).filter((t) => now - t < this.windowMs);
    this.hits.set(key, [...recent, now]);
    // Drop stale keys at most once a minute, so a flood of new keys cannot make every call slow.
    if (this.hits.size > 5000 && now - this.lastPrune > 60_000) this.prune(now);
  }

  /** Records a hit and returns true while the key is under its limit. */
  allow(key: string, now: number): boolean {
    if (!this.check(key, now)) return false;
    this.record(key, now);
    return true;
  }

  private prune(now: number): void {
    this.lastPrune = now;
    for (const [key, times] of this.hits) {
      if (times.every((t) => now - t >= this.windowMs)) this.hits.delete(key);
    }
  }
}

const sharedLimits = createLimits();

// --- mail -----------------------------------------------------------------------------------------
export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** Strips line breaks so user input can never add mail headers, break the subject or fake lines in the text mail. */
const oneLine = (value: string): string => value.replace(/[\r\n\u2028\u2029\u0085]+/g, ' ').trim();

function formatDate(date: string): string {
  const [y, m, d] = date.split('-').map(Number);
  return new Intl.DateTimeFormat('nl-NL', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(
    new Date(y, m - 1, d),
  );
}

export function buildMail(booking: Booking, address: { from: string; to: string[] }): Mail {
  const when = formatDate(booking.date);
  // Every row is one line; only the free message may span lines.
  const rows: [string, string][] = [
    ['Naam', booking.name],
    ['E-mail', booking.email || '–'],
    ['Telefoon', booking.phone || '–'],
    ['Datum', when],
    ['Plaats', booking.place],
    ['Soort feest', booking.partyType],
    ['Aantal gasten', booking.guests || '–'],
    ['Wensen', booking.wishes.length ? booking.wishes.join(', ') : '–'],
  ].map(([k, v]): [string, string] => [k, oneLine(v)]);
  const howToReply = booking.email
    ? 'Beantwoorden gaat direct naar de aanvrager.'
    : 'Geen e-mailadres opgegeven: bel of app het telefoonnummer.';
  const text = [...rows.map(([k, v]) => `${k}: ${v}`), '', 'Bericht:', booking.message || '–', '', howToReply].join('\n');
  const html = `<!doctype html><html><body style="font-family:system-ui,sans-serif;color:#0B0B14">
<h2 style="margin:0 0 12px">Nieuwe aanvraag: ${escapeHtml(booking.partyType)} op ${escapeHtml(when)}</h2>
<table cellpadding="6" style="border-collapse:collapse">${rows
    .map(
      ([k, v]) =>
        `<tr><td style="color:#666;vertical-align:top">${escapeHtml(k)}</td><td><strong>${escapeHtml(v)}</strong></td></tr>`,
    )
    .join('')}</table>
<p style="color:#666;margin:16px 0 4px">Bericht</p>
<p style="white-space:pre-wrap;margin:0">${escapeHtml(booking.message || '–')}</p>
<p style="color:#999;margin-top:24px;font-size:12px">${escapeHtml(howToReply)}</p>
</body></html>`;
  return {
    from: address.from,
    to: address.to,
    ...(booking.email ? { reply_to: oneLine(booking.email) } : {}),
    subject: oneLine(`Aanvraag: ${booking.partyType}, ${when} in ${booking.place} (${booking.name})`).slice(0, 200),
    text,
    html,
  };
}

const sendWithResend: SendMail = async (mail, apiKey) => {
  const res = await fetch(RESEND_URL, {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(mail),
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) {
    const detail = await res.text().catch(() => '');
    throw new Error(`Resend ${res.status}: ${detail.slice(0, 300)}`);
  }
};

// --- handler --------------------------------------------------------------------------------------
const json = (status: number, body: BookingResponse): Response =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
  });

export function parseRecipients(value: string | undefined): string[] {
  return (value ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter((s) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s));
}

async function readJson(request: Request): Promise<unknown> {
  const length = Number(request.headers.get('content-length') ?? '0');
  if (length > MAX_BODY_BYTES) throw new RangeError('too large');
  const raw = await request.text();
  if (new TextEncoder().encode(raw).length > MAX_BODY_BYTES) throw new RangeError('too large');
  return JSON.parse(raw);
}

/** Checks all limits first and records only when every one allows it. */
function withinLimits(limits: Limits, clientIp: string, now: number): boolean {
  const client = ipKey(clientIp);
  const ok = limits.perClient.check(client, now) && limits.perHour.check('site', now) && limits.perDay.check('site', now);
  if (ok) {
    limits.perClient.record(client, now);
    limits.perHour.record('site', now);
    limits.perDay.record('site', now);
  }
  return ok;
}

export async function handleBooking(request: Request, options: HandlerOptions): Promise<Response> {
  const { env, sendMail = sendWithResend, now = Date.now, log = () => {}, limits = sharedLimits, clientIp = 'unknown' } = options;

  if (request.method !== 'POST') {
    const res = json(405, { success: false, error: 'Alleen POST.' });
    res.headers.set('Allow', 'POST');
    return res;
  }
  if (!request.headers.get('content-type')?.includes('application/json')) {
    return json(415, { success: false, error: 'Verstuur het formulier als JSON.' });
  }

  let body: unknown;
  try {
    body = await readJson(request);
  } catch (error: unknown) {
    const tooLarge = error instanceof RangeError;
    return json(tooLarge ? 413 : 400, { success: false, error: tooLarge ? 'Bericht is te lang.' : 'Ongeldige aanvraag.' });
  }

  const result = validateBooking(body);
  if (!result.ok) {
    // A filled honeypot gets a quiet "success" so bots learn nothing.
    if (result.errors.website) return json(200, { success: true });
    return json(422, { success: false, error: 'Niet alles is goed ingevuld.', errors: result.errors });
  }
  const booking = result.data;

  if (now() - booking.startedAt < MIN_FILL_MS) return json(200, { success: true });
  if (!isUpcoming(booking.date, new Date(now()), TIME_ZONE)) {
    return json(422, { success: false, error: 'Kies een datum vanaf vandaag.', errors: { date: 'Kies een datum vanaf vandaag.' } });
  }
  if (!withinLimits(limits, clientIp, now())) {
    return json(429, { success: false, error: 'Te veel aanvragen. Probeer het later nog eens.' });
  }

  const to = parseRecipients(env.BOOKING_TO_EMAILS);
  const from = env.BOOKING_FROM_EMAIL?.trim();

  if (env.BOOKING_DRY_RUN === '1') {
    // Development and previews: everything but the actual send.
    const mail = buildMail(booking, { from: from || 'dry-run@localhost', to });
    log('booking: dry run, nothing sent', { subject: mail.subject, to: mail.to }, 'info');
    return json(200, { success: true, dryRun: true });
  }
  // Never tell a visitor their request arrived when it can't be sent.
  if (!env.RESEND_API_KEY || !to.length || !from) {
    log('booking: RESEND_API_KEY, BOOKING_TO_EMAILS or BOOKING_FROM_EMAIL is not configured');
    return json(500, { success: false, error: 'Het formulier is nog niet ingesteld. Probeer het later nog eens.' });
  }

  const mail = buildMail(booking, { from, to });

  try {
    await sendMail(mail, env.RESEND_API_KEY);
    return json(200, { success: true });
  } catch (error: unknown) {
    log('booking: sending failed', error instanceof Error ? error.message : error);
    return json(502, { success: false, error: 'Versturen lukte niet. Probeer het zo nog eens.' });
  }
}
