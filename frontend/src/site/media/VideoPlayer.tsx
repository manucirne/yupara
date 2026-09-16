import type { CSSProperties } from 'react';
import type { MediaItem } from '../../api';

/**
 * Uploaded video. `preload="metadata"` keeps a gallery of clips from
 * downloading every file just because the page opened.
 */
export function VideoPlayer({
  item,
  className,
  style,
}: {
  item: MediaItem;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <video
      className={className}
      style={{ objectPosition: item.position, ...style }}
      controls
      playsInline
      preload="metadata"
      poster={item.poster ?? undefined}
      aria-label={item.alt || item.caption || 'Vídeo'}
    >
      <source src={item.src} />
      Seu navegador não consegue reproduzir este vídeo.
    </video>
  );
}
