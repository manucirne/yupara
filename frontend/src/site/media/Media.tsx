import type { CSSProperties } from 'react';
import { media as mediaApi } from '../../api';
import type { MediaItem } from '../../api';
import { VideoPlayer } from './VideoPlayer';
import { LiteEmbed } from './LiteEmbed';

type Props = {
  item: MediaItem | null | undefined;
  className?: string;
  /** Tells the browser how wide the image renders, so it picks the right variant. */
  sizes?: string;
  eager?: boolean;
  style?: CSSProperties;
};

/**
 * The one renderer for every kind of media.
 *
 * Carousels, galleries, heroes and cards all go through here, which is why
 * video works in each of them without any of them knowing about video.
 */
export function Media({ item, className, sizes = '100vw', eager = false, style }: Props) {
  if (!item || !item.src) return null;

  if (item.kind === 'video') return <VideoPlayer item={item} className={className} style={style} />;
  if (item.kind === 'embed') return <LiteEmbed item={item} className={className} style={style} />;

  const set = mediaApi.srcSet(item);
  // The class goes on the <img>, and `picture { display: contents }` keeps the
  // wrapper out of the layout, so plain `img` selectors in the stylesheet
  // still apply exactly as they did before media items existed.
  return (
    <picture>
      {set && <source type="image/webp" srcSet={set} sizes={sizes} />}
      <img
        className={className}
        src={item.src}
        alt={item.alt}
        loading={eager ? 'eager' : 'lazy'}
        decoding="async"
        style={{ objectPosition: item.position, ...style }}
      />
    </picture>
  );
}

/**
 * Smallest generated width that still covers the screen.
 *
 * A CSS background can't use `srcset`, so the heroes used to load the 1600px
 * file everywhere, phones included. This picks by viewport width times pixel
 * density (capped at 2x, beyond which nobody sees the difference).
 */
export function pickWidth(widths: number[], viewport = typeof window === 'undefined' ? 1600 : window.innerWidth): number | undefined {
  if (!widths.length) return undefined;
  const dpr = typeof window === 'undefined' ? 1 : Math.min(window.devicePixelRatio || 1, 2);
  const needed = viewport * dpr;
  const sorted = [...widths].sort((a, b) => a - b);
  return sorted.find((width) => width >= needed) ?? sorted[sorted.length - 1];
}

/** For the places that paint media as a CSS background (page heroes). */
export function backgroundImage(item: MediaItem | null | undefined, width?: number): string | undefined {
  if (!item?.src) return undefined;
  const chosen = item.kind === 'image' ? width ?? pickWidth(item.widths) : undefined;
  const url = chosen && item.widths.includes(chosen)
    ? mediaApi.variantUrl(item.src, chosen)
    : item.poster ?? item.src;
  return `url('${url}')`;
}
