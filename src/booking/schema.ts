// The booking request, validated the same way in the browser and on the server.
import { z } from 'zod';

export const PARTY_TYPES = [
  'Huisfeest',
  'Verjaardag',
  'Studenten- of verenigingsfeest',
  'Bruiloft of jubileum',
  'Bedrijfsfeest',
  'Iets anders',
] as const;

export const EQUIPMENT_WISHES = ['Lasers', 'Moving head', "Strobo's", 'Rook', 'Weet ik nog niet'] as const;

/** A form filled in faster than this is treated as a bot. */
export const MIN_FILL_MS = 2500;

/** True for a real calendar day in YYYY-MM-DD (so 2027-02-31 is refused, not rolled over to March). */
export function isCalendarDate(value: string): boolean {
  const [y, m, d] = value.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
}

/** A trimmed string whose every failure (missing, wrong type, too long) has a Dutch message. */
const text = (max: number, missing = 'Vul dit veld in.') =>
  z.string({ error: missing }).trim().max(max, `Maximaal ${max} tekens.`);

/** Dutch and international numbers: digits with spaces, +, -, dots or brackets; 8 to 15 digits. */
export function isPhoneNumber(value: string): boolean {
  if (!/^[+(\d][\d\s().-]*$/.test(value)) return false;
  const digits = value.replace(/\D/g, '').length;
  return digits >= 8 && digits <= 15;
}

const isEmail = (value: string): boolean => z.email().safeParse(value).success;

export const CONTACT_MISSING = 'Vul je e-mailadres of telefoonnummer in, dan kunnen we je bereiken.';

const bookingSchema = z.object({
  name: text(80, 'Vul je naam in.').min(2, 'Vul je naam in.'),
  // Email and phone are each optional, but validateBooking requires at least one of them.
  email: text(120, 'Vul een geldig e-mailadres in.')
    .refine((v) => v === '' || isEmail(v), 'Vul een geldig e-mailadres in.')
    .optional()
    .default(''),
  phone: text(30, 'Vul een geldig telefoonnummer in.')
    .refine((v) => v === '' || isPhoneNumber(v), 'Vul een geldig telefoonnummer in.')
    .optional()
    .default(''),
  date: text(10, 'Kies een datum.').regex(/^\d{4}-\d{2}-\d{2}$/, 'Kies een datum.').refine(isCalendarDate, 'Kies een bestaande datum.'),
  place: text(80, 'Waar is het feest?').min(2, 'Waar is het feest?'),
  partyType: z.enum(PARTY_TYPES, { error: 'Kies wat voor feest het is.' }),
  guests: text(20).optional().default(''),
  wishes: z.array(z.enum(EQUIPMENT_WISHES), { error: 'Kies uit de lijst.' }).max(EQUIPMENT_WISHES.length).optional().default([]),
  message: text(2000).optional().default(''),
  // Anti-spam: a hidden field people never fill, and the time the form was opened.
  website: z.string().max(0, 'Spam.').optional().default(''),
  startedAt: z.number({ error: 'Ververs de pagina en probeer het opnieuw.' }).int().nonnegative(),
});

export type Booking = z.output<typeof bookingSchema>;

export type FieldErrors = Partial<Record<keyof Booking, string>>;

export type ValidationResult =
  | { ok: true; data: Booking }
  | { ok: false; errors: FieldErrors };

const filled = (value: unknown): boolean => typeof value === 'string' && value.trim() !== '';

export function validateBooking(input: unknown): ValidationResult {
  const parsed = bookingSchema.safeParse(input);
  const errors: FieldErrors = {};
  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      const key = issue.path[0] as keyof Booking | undefined;
      if (key && !errors[key]) errors[key] = issue.message;
    }
  }
  // Checked on the raw input so this message shows together with any other field errors.
  const raw = (input ?? {}) as Record<string, unknown>;
  if (!filled(raw.email) && !filled(raw.phone)) {
    errors.email ??= CONTACT_MISSING;
    errors.phone ??= CONTACT_MISSING;
  }
  if (parsed.success && Object.keys(errors).length === 0) return { ok: true, data: parsed.data };
  return { ok: false, errors };
}

/** Today as YYYY-MM-DD, in the given IANA time zone (default: the device's own). */
export function todayIn(now: Date = new Date(), timeZone?: string): string {
  // en-CA formats dates as YYYY-MM-DD.
  return new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
}

/** True when the YYYY-MM-DD date is today or later, in the given time zone (default: the device's own). */
export function isUpcoming(date: string, now: Date = new Date(), timeZone?: string): boolean {
  return date >= todayIn(now, timeZone);
}
