// First screen: the beams-room clip, darkened, with the slogan big.
import { Video } from '../components/Video';
import { clips } from '../media';
import { brand, contact } from '../content';
import styles from './Hero.module.css';

export function Hero() {
  return (
    <section className={styles.hero} aria-labelledby="slogan">
      <div className={styles.media}>
        <Video clip={clips.beamsRoom} eager className={styles.video} position="46% 35%" />
        <div className={styles.shade} />
      </div>

      <div className={styles.copy}>
        <h1 id="slogan" className={styles.slogan}>
          <span className={styles.question}>{brand.slogan.question}</span>{' '}
          <span className={styles.answer}>{brand.slogan.answer}</span>
        </h1>
        <p className={styles.offer}>{brand.intro}</p>
        <p className={styles.actions}>
          <a className={styles.cta} href="#boeken">
            {contact.formTitle}
          </a>
          <span className={styles.price}>{brand.pricing}</span>
        </p>
      </div>
    </section>
  );
}
