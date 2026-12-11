// Booking section: heading, contact options and the form.
import { useEffect, useRef } from 'react';
import { useBooking } from '../booking/useBooking';
import { contact } from '../content';
import { BookingFields } from './BookingFields';
import { Heading } from '../components/Heading';
import styles from './Booking.module.css';

export function Booking() {
  const booking = useBooking();
  const { status, message, onSubmit, reset } = booking;
  const sent = status === 'sent';
  const sending = status === 'sending';
  const againRef = useRef<HTMLButtonElement>(null);

  // The form (and its focused submit button) disappears once sent; keep focus in the section.
  useEffect(() => {
    if (sent) againRef.current?.focus();
  }, [sent]);

  return (
    <section id="boeken" className={styles.section} aria-labelledby="boeken-titel">
      <div className={styles.head}>
        <Heading id="boeken-titel" title={contact.formTitle} />
        <p className={styles.lead}>{contact.formLead}</p>
        <p className={styles.lead}>
          Liever zelf mailen? <a className={styles.mail} href={`mailto:${contact.email}`}>{contact.email}</a>
        </p>
        {contact.whatsappUrl && (
          <p className={styles.whatsapp}>
            <a href={contact.whatsappUrl} target="_blank" rel="noopener noreferrer">
              Liever WhatsApp? Stuur ons een bericht
            </a>
          </p>
        )}
      </div>

      <div className={styles.body}>
        {sent ? (
          <div className={styles.sent}>
            <button ref={againRef} type="button" className={styles.again} onClick={reset}>
              Nog een feest aanvragen
            </button>
          </div>
        ) : (
          <form className={styles.form} onSubmit={onSubmit} noValidate aria-label="Aanvraag">
            <BookingFields booking={booking} />
            <div className={styles.submitRow}>
              <button type="submit" className={styles.submit} aria-disabled={sending}>
                {sending ? 'Versturen…' : 'Verstuur aanvraag'}
              </button>
            </div>
          </form>
        )}
        <p
          id="boeken-status"
          className={sent ? `${styles.status} ${styles.statusSent}` : status === 'error' ? `${styles.status} ${styles.statusError}` : styles.status}
          role="status"
          aria-live="polite"
        >
          {sending ? 'Je aanvraag wordt verstuurd…' : message}
        </p>
      </div>
    </section>
  );
}
