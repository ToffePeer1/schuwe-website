// State for the booking form: values, per-field errors, submitting to /api/booking, and the
// anti-spam fields. The markup lives in sections/BookingFields.tsx.
import { useCallback, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { validateBooking, isUpcoming, todayIn, type FieldErrors } from './schema';
import { contact } from '../content';

export interface BookingValues {
  name: string;
  email: string;
  phone: string;
  date: string;
  place: string;
  partyType: string;
  guests: string;
  wishes: string[];
  message: string;
  website: string; // honeypot: render hidden, never fill
}

export type BookingStatus = 'idle' | 'sending' | 'sent' | 'error';

const EMPTY: BookingValues = {
  name: '',
  email: '',
  phone: '',
  date: '',
  place: '',
  partyType: '',
  guests: '',
  wishes: [],
  message: '',
  website: '',
};

type TextField = Exclude<keyof BookingValues, 'wishes'>;

export interface UseBooking {
  values: BookingValues;
  errors: FieldErrors;
  status: BookingStatus;
  /** Message for the whole form (network or server error, or the thank-you). */
  message: string | null;
  /** Spread on an <input>/<select>/<textarea>: name, value, onChange, aria-invalid. */
  field: (name: TextField) => {
    name: TextField;
    id: string;
    value: string;
    onChange: (e: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => void;
    'aria-invalid': boolean;
    'aria-describedby': string | undefined;
  };
  /** id for a field's error element, matching aria-describedby. */
  errorId: (name: keyof BookingValues) => string;
  toggleWish: (wish: string) => void;
  onSubmit: (e: FormEvent) => void;
  reset: () => void;
  /** Earliest selectable date (today), for <input type="date" min>. */
  minDate: string;
}

export function useBooking(idPrefix = 'boek'): UseBooking {
  const [values, setValues] = useState<BookingValues>(EMPTY);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [status, setStatus] = useState<BookingStatus>('idle');
  const [message, setMessage] = useState<string | null>(null);
  const startedAt = useRef(Date.now());

  const setValue = useCallback(<K extends keyof BookingValues>(name: K, value: BookingValues[K]) => {
    setValues((v) => ({ ...v, [name]: value }));
    setErrors((e) => (e[name as keyof FieldErrors] ? { ...e, [name]: undefined } : e));
  }, []);

  const errorId = (name: keyof BookingValues) => `${idPrefix}-${name}-fout`;

  const field: UseBooking['field'] = (name) => ({
    name,
    id: `${idPrefix}-${name}`,
    value: values[name],
    onChange: (e) => setValue(name, e.target.value),
    'aria-invalid': !!errors[name as keyof FieldErrors],
    'aria-describedby': errors[name as keyof FieldErrors] ? errorId(name) : undefined,
  });

  const toggleWish = (wish: string) =>
    setValue('wishes', values.wishes.includes(wish) ? values.wishes.filter((w) => w !== wish) : [...values.wishes, wish]);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (status === 'sending') return;
    const payload = { ...values, startedAt: startedAt.current };
    const local = validateBooking(payload);
    if (!local.ok) {
      setErrors(local.errors);
      setMessage('Niet alles is goed ingevuld.');
      setStatus('error');
      return;
    }
    if (!isUpcoming(values.date)) {
      setErrors({ date: 'Kies een datum vanaf vandaag.' });
      setMessage('Kies een datum vanaf vandaag.');
      setStatus('error');
      return;
    }
    setStatus('sending');
    setMessage(null);
    try {
      const res = await fetch('/api/booking', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const body = (await res.json().catch(() => ({}))) as { success?: boolean; error?: string; errors?: FieldErrors };
      if (res.ok && body.success) {
        setStatus('sent');
        setMessage(contact.success);
        return;
      }
      setErrors(body.errors ?? {});
      setMessage(body.error ?? 'Versturen lukte niet. Probeer het zo nog eens.');
      setStatus('error');
    } catch {
      setMessage('Geen verbinding. Probeer het zo nog eens.');
      setStatus('error');
    }
  };

  const reset = () => {
    setValues(EMPTY);
    setErrors({});
    setStatus('idle');
    setMessage(null);
    startedAt.current = Date.now();
  };

  return { values, errors, status, message, field, errorId, toggleWish, onSubmit: (e) => void onSubmit(e), reset, minDate: todayIn() };
}
