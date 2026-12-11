// How it works: three steps, then one line about the price.
import { howItWorks } from '../content';
import { Heading } from '../components/Heading';
import styles from './Steps.module.css';

export function Steps() {
  return (
    <section className={styles.section} aria-labelledby="werkwijze">
      <Heading id="werkwijze" title="Hoe het werkt" />

      <ol className={styles.steps}>
        {howItWorks.map((s, i) => (
          <li key={s.step} className={styles.step}>
            <span className={styles.num} aria-hidden="true">
              {i + 1}
            </span>
            <h3 className={styles.title}>{s.step}</h3>
            <p className={styles.text}>{s.text}</p>
          </li>
        ))}
      </ol>

      <p className={styles.price}>
        De prijs hangt af van wat je wilt en waar het feest is. Daarom krijg je eerst een voorstel.
      </p>
    </section>
  );
}
