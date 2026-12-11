// A silent looping clip that only loads near the viewport, pauses off screen, and shows just
// its poster when the visitor prefers reduced motion.
import { useEffect, useRef, useState } from 'react';
import type { Clip } from '../media';
import { usePrefersReducedMotion } from '../hooks';

interface VideoProps {
  clip: Clip;
  className?: string;
  /** Load right away (only for the first screen). */
  eager?: boolean;
  /** CSS object-position, e.g. "50% 30%". */
  position?: string;
  /** Start offset in seconds, so clips next to each other don't loop in sync. */
  startAt?: number;
}

export function Video({ clip, className, eager = false, position, startAt = 0 }: VideoProps) {
  const ref = useRef<HTMLVideoElement>(null);
  const reduced = usePrefersReducedMotion();
  const [load, setLoad] = useState(eager);

  useEffect(() => {
    const el = ref.current;
    if (!el || reduced) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setLoad(true);
          // A browser may refuse autoplay (e.g. in power-saving mode); the poster then stays visible.
          el.play().catch(() => undefined);
        } else {
          el.pause();
        }
      },
      { rootMargin: '200px 0px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [reduced]);

  useEffect(() => {
    const el = ref.current;
    if (!el || !load || !startAt) return;
    const seek = () => {
      el.currentTime = startAt % clip.seconds;
    };
    if (el.readyState >= 1) seek();
    else el.addEventListener('loadedmetadata', seek, { once: true });
  }, [load, startAt, clip.seconds]);

  return (
    <video
      ref={ref}
      className={className}
      style={{ objectFit: 'cover', objectPosition: position, display: 'block' }}
      poster={clip.poster}
      src={load && !reduced ? clip.src : undefined}
      width={clip.width}
      height={clip.height}
      muted
      loop
      playsInline
      autoPlay={!reduced}
      preload={eager ? 'auto' : 'none'}
      aria-label={clip.label}
      disablePictureInPicture
    />
  );
}
