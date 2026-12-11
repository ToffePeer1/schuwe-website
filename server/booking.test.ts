import { describe, expect, it, vi } from 'vitest';
import { buildMail, escapeHtml, handleBooking, parseRecipients, RateLimiter, type BookingEnv, type Mail } from './booking';
import { validateBooking, isUpcoming, isCalendarDate, isPhoneNumber, CONTACT_MISSING } from '../src/booking/schema';

const NOW = Date.parse('2026-12-11T12:00:00Z');
const FROM = 'Schuwe <boekingen@schuwelichtoplossingen.nl>';
const env: BookingEnv = {
  RESEND_API_KEY: 're_test',
  BOOKING_TO_EMAILS: 'peer@example.com, niels@example.com',
  BOOKING_FROM_EMAIL: FROM,
};

const valid = {
  name: 'Sam de Vries',
  email: 'sam@example.com',
  date: '2027-01-16',
  place: 'Breda',
  partyType: 'Verjaardag',
  guests: '60',
  wishes: ['Lasers', 'Rook'],
  message: 'Graag lasers boven de dansvloer.',
  website: '',
  startedAt: NOW - 60_000,
};

function post(body: unknown, headers: Record<string, string> = {}): Request {
  return new Request('http://localhost/api/booking', {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...headers },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
}

function setup(overrides: BookingEnv = {}) {
  const sendMail = vi.fn<(mail: Mail, key: string) => Promise<void>>().mockResolvedValue(undefined);
  const log = vi.fn();
  const limits = {
    perClient: new RateLimiter(3, 3_600_000),
    perHour: new RateLimiter(5, 3_600_000),
    perDay: new RateLimiter(100, 86_400_000),
  };
  const options = { env: { ...env, ...overrides }, sendMail, log, now: () => NOW, limits, clientIp: '1.2.3.4' };
  return { sendMail, log, options };
}

describe('validateBooking', () => {
  it('accepts a complete request and trims fields', () => {
    const result = validateBooking({ ...valid, name: '  Sam  ' });
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.data.name).toBe('Sam');
  });

  it('fills defaults for optional fields', () => {
    const { guests: _g, wishes: _w, message: _m, website: _s, ...required } = valid;
    const result = validateBooking(required);
    expect(result.ok && result.data.wishes).toEqual([]);
  });

  it('returns a Dutch message per invalid field', () => {
    const result = validateBooking({ ...valid, email: 'nope', date: 'morgen', partyType: 'Rave' });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.email).toMatch(/e-mailadres/);
      expect(result.errors.date).toMatch(/datum/);
      expect(result.errors.partyType).toMatch(/feest/);
    }
  });

  it('gives Dutch messages for missing fields too', () => {
    const result = validateBooking({ name: 'x' });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      for (const message of Object.values(result.errors)) expect(message).not.toMatch(/Invalid|expected/);
      expect(result.errors.place).toBe('Waar is het feest?');
    }
  });

  it('accepts a phone number instead of an email address', () => {
    const result = validateBooking({ ...valid, email: '', phone: '06 12 34 56 78' });
    expect(result.ok).toBe(true);
  });

  it('requires an email address or a phone number, and says so on both fields', () => {
    const result = validateBooking({ ...valid, email: '', phone: '  ' });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.email).toBe(CONTACT_MISSING);
      expect(result.errors.phone).toBe(CONTACT_MISSING);
    }
  });

  it('shows the contact message together with other errors', () => {
    const result = validateBooking({ ...valid, email: '', place: '' });
    expect(!result.ok && result.errors.place && result.errors.phone).toBeTruthy();
  });

  it('checks phone numbers when given', () => {
    expect(isPhoneNumber('+31 6 1234 5678')).toBe(true);
    expect(isPhoneNumber('(076) 123-45-67')).toBe(true);
    expect(isPhoneNumber('1234')).toBe(false);
    expect(isPhoneNumber('bel me')).toBe(false);
    expect(validateBooking({ ...valid, phone: 'abc' }).ok).toBe(false);
  });

  it('rejects an unknown equipment wish', () => {
    expect(validateBooking({ ...valid, wishes: ['Vuurwerk'] }).ok).toBe(false);
  });
});

describe('isUpcoming', () => {
  it('counts today as upcoming and yesterday as past', () => {
    const now = new Date(2026, 11, 11, 23, 0);
    expect(isUpcoming('2026-12-11', now)).toBe(true);
    expect(isUpcoming('2026-12-10', now)).toBe(false);
  });

  it('uses Amsterdam time when asked, whatever the server zone', () => {
    // 23:30 UTC on 11 Dec is already 12 Dec in Amsterdam.
    const late = new Date(Date.UTC(2026, 11, 11, 23, 30));
    expect(isUpcoming('2026-12-11', late, 'Europe/Amsterdam')).toBe(false);
    expect(isUpcoming('2026-12-12', late, 'Europe/Amsterdam')).toBe(true);
  });
});

describe('isCalendarDate', () => {
  it('refuses days that do not exist', () => {
    expect(isCalendarDate('2027-02-28')).toBe(true);
    expect(isCalendarDate('2027-02-31')).toBe(false);
    expect(isCalendarDate('2028-02-29')).toBe(true);
    expect(isCalendarDate('2027-13-01')).toBe(false);
  });

  it('makes the schema reject them with a Dutch message', () => {
    const result = validateBooking({ ...valid, date: '2027-02-31' });
    expect(!result.ok && result.errors.date).toBe('Kies een bestaande datum.');
  });
});

describe('parseRecipients', () => {
  it('splits, trims and drops invalid addresses', () => {
    expect(parseRecipients(' a@b.nl, ,nope, c@d.com ')).toEqual(['a@b.nl', 'c@d.com']);
    expect(parseRecipients(undefined)).toEqual([]);
  });
});

describe('buildMail', () => {
  it('escapes HTML and keeps the subject on one line', () => {
    const result = validateBooking({ ...valid, name: 'Sam\r\nBcc: x@y.z', message: '<script>alert(1)</script>' });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const mail = buildMail(result.data, { from: FROM, to: ['a@b.nl'] });
    expect(mail.subject).not.toMatch(/[\r\n]/);
    expect(mail.html).not.toContain('<script>');
    expect(mail.html).toContain('&lt;script&gt;');
    expect(mail.reply_to).toBe('sam@example.com');
    expect(mail.text).toContain('Breda');
  });

  it('keeps single-line fields on one line in the text mail', () => {
    const result = validateBooking({ ...valid, place: 'Breda\nE-mail: baas@example.com', guests: '60\u2028x' });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const mail = buildMail(result.data, { from: FROM, to: ['a@b.nl'] });
    expect(mail.text).toContain('Plaats: Breda E-mail: baas@example.com');
    expect(mail.text.split('\n').filter((l) => l.startsWith('E-mail:'))).toEqual(['E-mail: sam@example.com']);
    expect(mail.text).not.toContain('\u2028');
  });

  it('leaves out reply-to and says to call when only a phone number was given', () => {
    const result = validateBooking({ ...valid, email: '', phone: '0612345678' });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const mail = buildMail(result.data, { from: FROM, to: ['a@b.nl'] });
    expect(mail.reply_to).toBeUndefined();
    expect(mail.text).toContain('Telefoon: 0612345678');
    expect(mail.text).toContain('bel of app');
  });

  it('escapes all five HTML characters', () => {
    expect(escapeHtml(`<a href="x">&'</a>`)).toBe('&lt;a href=&quot;x&quot;&gt;&amp;&#39;&lt;/a&gt;');
  });
});

describe('handleBooking', () => {
  it('sends one mail to both owners with the customer as reply-to', async () => {
    const { sendMail, options } = setup();
    const res = await handleBooking(post(valid), options);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ success: true });
    expect(sendMail).toHaveBeenCalledOnce();
    const [mail, key] = sendMail.mock.calls[0];
    expect(mail.to).toEqual(['peer@example.com', 'niels@example.com']);
    expect(mail.reply_to).toBe('sam@example.com');
    expect(key).toBe('re_test');
  });

  it('rejects other methods and content types', async () => {
    const { options } = setup();
    expect((await handleBooking(new Request('http://localhost/api/booking'), options)).status).toBe(405);
    expect((await handleBooking(post('x', { 'content-type': 'text/plain' }), options)).status).toBe(415);
  });

  it('rejects malformed and oversized bodies', async () => {
    const { options } = setup();
    expect((await handleBooking(post('{nope'), options)).status).toBe(400);
    const huge = post({ ...valid, message: 'x'.repeat(20_000) });
    expect((await handleBooking(huge, options)).status).toBe(413);
  });

  it('returns field errors for invalid input', async () => {
    const { sendMail, options } = setup();
    const res = await handleBooking(post({ ...valid, email: 'x' }), options);
    expect(res.status).toBe(422);
    expect((await res.json()).errors.email).toBeTruthy();
    expect(sendMail).not.toHaveBeenCalled();
  });

  it('rejects a date in the past', async () => {
    const { options } = setup();
    const res = await handleBooking(post({ ...valid, date: '2026-01-01' }), options);
    expect(res.status).toBe(422);
  });

  it('quietly drops honeypot and too-fast submissions', async () => {
    const { sendMail, options } = setup();
    const bot = await handleBooking(post({ ...valid, website: 'http://spam' }), options);
    const fast = await handleBooking(post({ ...valid, startedAt: NOW - 500 }), options);
    expect(bot.status).toBe(200);
    expect(fast.status).toBe(200);
    expect(sendMail).not.toHaveBeenCalled();
  });

  it('rate limits per client address, ignoring forwarded headers', async () => {
    const { options } = setup();
    for (let i = 0; i < 3; i += 1) expect((await handleBooking(post(valid), options)).status).toBe(200);
    expect((await handleBooking(post(valid, { 'x-forwarded-for': '9.9.9.9' }), options)).status).toBe(429);
    expect((await handleBooking(post(valid), { ...options, clientIp: '5.6.7.8' })).status).toBe(200);
  });

  it('limits IPv6 visitors per /64 network', async () => {
    const { options } = setup();
    for (let i = 1; i <= 3; i += 1) {
      expect((await handleBooking(post(valid), { ...options, clientIp: `2001:db8:1:2::${i}` })).status).toBe(200);
    }
    expect((await handleBooking(post(valid), { ...options, clientIp: '2001:db8:1:2::99' })).status).toBe(429);
  });

  it('caps the whole site per hour, whatever the address', async () => {
    const { sendMail, options } = setup();
    for (let i = 1; i <= 5; i += 1) {
      expect((await handleBooking(post(valid), { ...options, clientIp: `10.0.0.${i}` })).status).toBe(200);
    }
    expect((await handleBooking(post(valid), { ...options, clientIp: '10.0.0.6' })).status).toBe(429);
    expect(sendMail).toHaveBeenCalledTimes(5);
  });

  it('answers 405 with an Allow header', async () => {
    const { options } = setup();
    const res = await handleBooking(new Request('http://localhost/api/booking'), options);
    expect(res.headers.get('allow')).toBe('POST');
  });

  it('runs dry only when asked to', async () => {
    const { sendMail, log, options } = setup({ RESEND_API_KEY: '', BOOKING_DRY_RUN: '1' });
    const res = await handleBooking(post(valid), options);
    expect(await res.json()).toEqual({ success: true, dryRun: true });
    expect(sendMail).not.toHaveBeenCalled();
    expect(log).toHaveBeenCalled();
  });

  it('never reports success without an API key outside dry-run mode', async () => {
    const { sendMail, options } = setup({ RESEND_API_KEY: '' });
    const res = await handleBooking(post(valid), options);
    expect(res.status).toBe(500);
    expect((await res.json()).success).toBe(false);
    expect(sendMail).not.toHaveBeenCalled();
  });

  it('fails clearly when recipients are missing', async () => {
    const { options } = setup({ BOOKING_TO_EMAILS: '' });
    expect((await handleBooking(post(valid), options)).status).toBe(500);
  });

  it('reports a send failure without leaking details', async () => {
    const { sendMail, log, options } = setup();
    sendMail.mockRejectedValueOnce(new Error('Resend 403: domain not verified'));
    const res = await handleBooking(post(valid), options);
    expect(res.status).toBe(502);
    expect(JSON.stringify(await res.json())).not.toContain('403');
    expect(log).toHaveBeenCalledWith('booking: sending failed', 'Resend 403: domain not verified');
  });
});

describe('RateLimiter', () => {
  it('forgets hits after the window', () => {
    const limiter = new RateLimiter(1, 1000);
    expect(limiter.allow('a', 0)).toBe(true);
    expect(limiter.allow('a', 500)).toBe(false);
    expect(limiter.allow('a', 1500)).toBe(true);
  });
});
