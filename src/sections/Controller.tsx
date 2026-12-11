// The homemade controller: the box, the phone page, and what it means for safety with the big laser.
import { controller, safety } from '../content';
import { controllerScreen, stills } from '../media';
import { Heading } from '../components/Heading';
import { Picture } from '../components/Picture';
import styles from './Controller.module.css';

export function Controller() {
  return (
    <section className={styles.section} aria-labelledby="controller">
      <div className={styles.head}>
        <Heading id="controller" title={controller.title} />
        <p className={styles.lead}>{controller.lead}</p>
      </div>

      <div className={styles.build}>
        <div className={styles.buildTop}>
          <Picture still={stills.controllerTop} className={styles.photo} />
        </div>
        <div className={styles.buildText}>
          <h3 className={styles.title}>Het kastje</h3>
          <p className={styles.body}>{controller.hardware}</p>
        </div>
        <div className={styles.buildXlr}>
          <Picture still={stills.controllerXlr} className={styles.photo} />
        </div>
      </div>

      <div className={styles.phone}>
        <figure className={styles.screen}>
          <img
            src={controllerScreen.src}
            alt={controllerScreen.alt}
            width={controllerScreen.width}
            height={controllerScreen.height}
            loading="lazy"
            decoding="async"
          />
        </figure>
        <div className={styles.phoneText}>
          <h3 className={styles.title}>Op de telefoon</h3>
          <dl className={styles.points}>
            {controller.points.map((p) => (
              <div key={p.title} className={styles.point}>
                <dt>{p.title}</dt>
                <dd>{p.text}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>

      <div className={styles.safe}>
        <h3 className={styles.safeTitle}>{safety.title}</h3>
        <p className={styles.body}>{safety.text}</p>
      </div>
    </section>
  );
}
