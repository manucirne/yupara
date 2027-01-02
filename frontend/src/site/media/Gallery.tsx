import type { MediaItem } from '../../api';
import { Media } from './Media';

/** Mosaic grid. Any slot can hold a video instead of a photo. */
export function GalleryGrid({ items, label }: { items: MediaItem[]; label?: string }) {
  if (!items.length) return null;
  return (
    <div className="gallery-grid" aria-label={label}>
      {items.map((item, index) => (
        <figure className={`gallery-item gallery-item-${index + 1} gallery-item-${item.kind}`} key={`${item.src}-${index}`}>
          <Media item={item} sizes={gallerySizes(index)} />
          {item.caption && <figcaption>{item.caption}</figcaption>}
        </figure>
      ))}
    </div>
  );
}

/**
 * Must match the grid in site.css: the first tile spans two columns (and two
 * rows) everywhere, the fourth spans two columns on desktop. With a flat
 * "25vw" the big tile got a variant half its size and looked soft.
 */
function gallerySizes(index: number): string {
  if (index === 0) return '(max-width: 760px) 100vw, 50vw';
  if (index === 3) return '(max-width: 760px) 50vw, 50vw';
  return '(max-width: 760px) 50vw, 25vw';
}
