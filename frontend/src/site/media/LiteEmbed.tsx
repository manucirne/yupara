import { useState, type CSSProperties } from 'react';
import { media as mediaApi } from '../../api';
import type { MediaItem } from '../../api';

/**
 * YouTube/Vimeo without the weight.
 *
 * A real embed pulls hundreds of kilobytes of third-party script on every page
 * view, even if nobody presses play. This shows the cover image and only
 * creates the iframe once the visitor asks for it.
 */
export function LiteEmbed({
  item,
  className,
  style,
}: {
  item: MediaItem;
  className?: string;
  style?: CSSProperties;
}) {
  const [playing, setPlaying] = useState(false);
  const label = item.alt || item.caption || 'Assistir ao vídeo';

  if (playing) {
    return (
      <iframe
        className={className}
        style={style}
        src={mediaApi.embedUrl(item)}
        title={label}
        allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture"
        allowFullScreen
      />
    );
  }

  return (
    <button
      type="button"
      className={`lite-embed ${className ?? ''}`}
      style={{ backgroundImage: item.poster ? `url('${item.poster}')` : undefined, ...style }}
      onClick={() => setPlaying(true)}
      aria-label={label}
    >
      <span className="lite-embed-play" aria-hidden="true">▶</span>
    </button>
  );
}
