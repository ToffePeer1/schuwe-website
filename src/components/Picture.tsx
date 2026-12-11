// A photo, lazy-loaded and with its real size so nothing jumps while it loads.
import type { Still } from '../media';

interface PictureProps {
  still: Still;
  className?: string;
}

export function Picture({ still, className }: PictureProps) {
  return (
    <img
      className={className}
      src={still.src}
      alt={still.alt}
      width={still.width}
      height={still.height}
      loading="lazy"
      decoding="async"
    />
  );
}
