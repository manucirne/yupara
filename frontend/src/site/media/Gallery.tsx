import type { MediaItem } from '../../api';
import { Media } from './Media';

/** Mosaic grid. Any slot can hold a video instead of a photo. */
export function GalleryGrid({ items, label }: { items: MediaItem[]; label?: string }) {
  if (!items.length) return null;
  return (
    <div className="gallery-grid" aria-label={label}>
      {items.map((item, index) => (
        <figure className={`gallery-item gallery-item-${index + 1} gallery-item-${item.kind}`} key={`${item.src}-${index}`}>
          <Media item={item} sizes="(max-width: 760px) 50vw, 25vw" />
          {item.caption && <figcaption>{item.caption}</figcaption>}
        </figure>
      ))}
    </div>
  );
}
