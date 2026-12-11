// What comes along: a short list, count and name big, the model small in cyan, with a photo of one
// of the small lasers.
import { fixtures } from '../content';
import { stills } from '../media';
import { Heading } from '../components/Heading';
import { Picture } from '../components/Picture';
import styles from './Equipment.module.css';

export function Equipment() {
  return (
    <section className={styles.section} aria-labelledby="spullen">
      <div className={styles.head}>
        <Heading id="spullen" title="Wat we meenemen" />
        <figure className={styles.figure}>
          <Picture still={stills.laserFan} className={styles.photo} />
          <figcaption className={styles.caption}>Een van de kleine lasers, in de rook.</figcaption>
        </figure>
      </div>

      <ul className={styles.list}>
        {fixtures.map((f) => (
          <li key={f.id} className={styles.row}>
            <span className={styles.count}>
              {f.count}
              <span className={styles.times} aria-hidden="true">
                &times;
              </span>
            </span>
            <div className={styles.what}>
              <h3 className={styles.name}>{f.name}</h3>
              {f.model && <p className={styles.model}>{f.model}</p>}
            </div>
            <p className={styles.does}>{f.does}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
