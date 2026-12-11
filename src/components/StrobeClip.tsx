// The strobe clip flashes many times per second. Flashing content must never start by itself
// (WCAG 2.3.1, photosensitive epilepsy), so it shows a poster and a warning until someone presses play.
import { useRef, useState } from 'react';
import { clips } from '../media';
import styles from './StrobeClip.module.css';

export function StrobeClip() {
  const clip = clips.strobe;
  const video = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);

  const start = () => {
    setPlaying(true);
    // Wait a frame so the <video> has its src before play() is called.
    requestAnimationFrame(() => video.current?.play().catch(() => setPlaying(false)));
  };

  return (
    <div className={styles.wrap}>
      <video
        ref={video}
        className={styles.video}
        poster={clip.poster}
        src={playing ? clip.src : undefined}
        width={clip.width}
        height={clip.height}
        muted
        playsInline
        loop
        controls={playing}
        preload="none"
        aria-label={clip.label}
      />
      {!playing && (
        <button type="button" className={styles.play} onClick={start}>
          <span className={styles.icon} aria-hidden="true" />
          <span className={styles.label}>Afspelen</span>
          <span className={styles.warning}>Let op: flitsend licht</span>
        </button>
      )}
    </div>
  );
}
