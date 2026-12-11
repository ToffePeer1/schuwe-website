// The booking form's fields: large underlined inputs on black. State comes from useBooking().
import type { ReactNode } from 'react';
import { EQUIPMENT_WISHES, PARTY_TYPES } from '../booking/schema';
import type { UseBooking } from '../booking/useBooking';
import styles from './Booking.module.css';

interface FieldProps {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  errorId: string;
  className?: string;
  children: ReactNode;
}

function Field({ id, label, hint, error, errorId, className, children }: FieldProps) {
  return (
    <div className={[styles.field, className].filter(Boolean).join(' ')}>
      <label htmlFor={id} className={styles.label}>
        {label}
        {hint && <span className={styles.optional}> {hint}</span>}
      </label>
      {children}
      {error && (
        <p id={errorId} className={styles.error}>
          {error}
        </p>
      )}
    </div>
  );
}

export function BookingFields({ booking }: { booking: UseBooking }) {
  const { field, errors, errorId, values, toggleWish, minDate } = booking;
  const props = (name: Parameters<UseBooking['field']>[0]) => ({ ...field(name), className: styles.input });
  const wishError = errors.wishes;
  // The "email or phone" message is the same on both fields; show it once, under the pair.
  const contactError = errors.email && errors.email === errors.phone ? errors.email : null;

  return (
    <div className={styles.grid}>
      <Field id={field('name').id} label="Naam" error={errors.name} errorId={errorId('name')} className={styles.wide}>
        <input {...props('name')} type="text" autoComplete="name" required />
      </Field>

      <p className={`${styles.pairNote} ${styles.wide}`}>Hoe kunnen we je bereiken? Een van de twee is genoeg.</p>
      <Field id={field('email').id} label="E-mail" error={contactError ? undefined : errors.email} errorId={errorId('email')}>
        <input {...props('email')} type="email" autoComplete="email" inputMode="email" />
      </Field>
      <Field id={field('phone').id} label="Telefoon" error={contactError ? undefined : errors.phone} errorId={errorId('phone')}>
        <input {...props('phone')} type="tel" autoComplete="tel" inputMode="tel" />
      </Field>
      {contactError && (
        <p id={errorId('email')} className={`${styles.error} ${styles.wide}`}>
          <span id={errorId('phone')}>{contactError}</span>
        </p>
      )}

      <Field id={field('date').id} label="Datum van het feest" error={errors.date} errorId={errorId('date')}>
        <input {...props('date')} type="date" min={minDate} required />
      </Field>
      <Field id={field('place').id} label="Plaats" error={errors.place} errorId={errorId('place')}>
        <input {...props('place')} type="text" autoComplete="address-level2" required />
      </Field>
      <Field id={field('partyType').id} label="Wat voor feest" error={errors.partyType} errorId={errorId('partyType')}>
        <select {...props('partyType')} className={`${styles.input} ${styles.select}`} required>
          <option value="" disabled>
            Kies er een
          </option>
          {PARTY_TYPES.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
      </Field>
      <Field id={field('guests').id} label="Aantal gasten" hint="(ongeveer, mag leeg)" error={errors.guests} errorId={errorId('guests')} className={styles.small}>
        <input {...props('guests')} type="text" inputMode="numeric" />
      </Field>

      <fieldset className={`${styles.wishes} ${styles.wide}`} aria-describedby={wishError ? errorId('wishes') : undefined}>
        <legend className={styles.label}>
          Waar denk je aan?<span className={styles.optional}> (mag leeg)</span>
        </legend>
        <div className={styles.chips}>
          {EQUIPMENT_WISHES.map((wish) => (
            <label key={wish} className={styles.chip}>
              <input
                type="checkbox"
                className={`visually-hidden ${styles.chipInput}`}
                checked={values.wishes.includes(wish)}
                onChange={() => toggleWish(wish)}
              />
              <span className={styles.chipFace}>{wish}</span>
            </label>
          ))}
        </div>
        {wishError && (
          <p id={errorId('wishes')} className={styles.error}>
            {wishError}
          </p>
        )}
      </fieldset>

      <Field id={field('message').id} label="Nog iets dat we moeten weten?" hint="(mag leeg)" error={errors.message} errorId={errorId('message')} className={styles.wide}>
        <textarea {...props('message')} rows={3} className={`${styles.input} ${styles.textarea}`} />
      </Field>

      <div className="visually-hidden" aria-hidden="true">
        <label htmlFor={field('website').id}>Website (niet invullen)</label>
        <input {...field('website')} type="text" tabIndex={-1} autoComplete="off" />
      </div>
    </div>
  );
}
