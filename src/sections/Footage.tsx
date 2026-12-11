// Footage: a sideways-scrolling row of portrait clips, then the wide green-laser clip.
// The strobe clip flashes, so it only plays when the visitor asks for it.
import { Video } from '../components/Video';
import { clips, type Clip } from '../media';
import { Heading } from '../components/Heading';
import { StrobeClip } from '../components/StrobeClip';
import styles from './Footage.module.css';

interface ReelItem {
  clip: Clip;
  position: string;
  startAt?: number;
  caption: string;
}

const REEL: ReelItem[] = [
  { clip: clips.silhouettes, position: '50% 50%', caption: 'Achter op de dansvloer' },
  { clip: clips.dancefloor, position: '40% 50%', startAt: 1.5, caption: 'Tegenlicht door de rook' },
];

export function Footage() {
  const total = REEL.length + 1;
  return (
    <section className={styles.section} aria-labelledby="beeld">
      <div className={styles.head}>
        <Heading id="beeld" title="Zo ziet het eruit" sub="Beelden van feesten waar we het licht deden." />
      </div>

      <div className={styles.reel} role="region" aria-label="Filmpjes, scroll opzij voor meer" tabIndex={0}>
        <ul className={styles.track}>
          {REEL.map(({ clip, position, startAt, caption }, i) => (
            <li key={clip.id} className={styles.frame}>
              <figure className={styles.figure}>
                <div className={styles.screen}>
                  <Video clip={clip} className={styles.video} position={position} startAt={startAt} />
                </div>
                <figcaption className={styles.caption}>
                  <span className={styles.count} aria-hidden="true">
                    {i + 1}/{total}
                  </span>
                  {caption}
                </figcaption>
              </figure>
            </li>
          ))}
          <li className={styles.frame}>
            <figure className={styles.figure}>
              <div className={styles.screen}>
                <StrobeClip />
              </div>
              <figcaption className={styles.caption}>
                <span className={styles.count} aria-hidden="true">
                  {total}/{total}
                </span>
                De strobo&rsquo;s (gezichten vervaagd)
              </figcaption>
            </figure>
          </li>
        </ul>
      </div>

      <figure className={styles.strip}>
        <div className={styles.stripFrame}>
          <Video clip={clips.greenLaser} className={styles.video} position="50% 62%" />
        </div>
        <figcaption className={styles.stripCaption}>Groene laserwaaiers onder de ballonnen</figcaption>
      </figure>
    </section>
  );
}
