// A still as WebP with a JPG fallback, lazy and with its real size so nothing jumps.
import type { Still } from '../media';

interface PictureProps {
  still: Still;
  className?: string;
}

export function Picture({ still, className }: PictureProps) {
  return (
    <picture>
      <source srcSet={still.src} type="image/webp" />
      <img
        className={className}
        src={still.jpg}
        alt={still.alt}
        width={still.width}
        height={still.height}
        loading="lazy"
        decoding="async"
      />
    </picture>
  );
}
