import { Image as ImageIcon } from 'lucide-react';
import { useMediaUrl } from '../../hooks/useMediaUrl';

export default function MediaPreview({
  src,
  alt = 'Pratinjau gambar',
  className = 'h-12 w-12 rounded-xl',
  iconClassName = 'h-5 w-5 text-primary/70',
  fit = 'cover',
  surfaceClassName = 'bg-surface-muted',
}) {
  const resolved = useMediaUrl(src);
  const fitClass = fit === 'contain' ? 'object-contain' : 'object-cover';

  if (resolved) {
    return (
      <img
        src={resolved}
        alt={alt}
        className={`border border-border ${fitClass} ${surfaceClassName} ${className}`}
      />
    );
  }

  return (
    <div
      className={`flex items-center justify-center border border-border/70 ${surfaceClassName} ${className}`}
      aria-label={alt}
    >
      <ImageIcon className={iconClassName} />
    </div>
  );
}
