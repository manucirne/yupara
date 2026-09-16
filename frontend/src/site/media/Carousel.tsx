import { useCallback, useEffect, useRef, useState } from 'react';
import type { MediaItem } from '../../api';
import { Media } from './Media';

/**
 * Scroll-snap carousel. Images, uploaded videos and embeds all render through
 * <Media>, so a mixed list of photos and clips just works.
 */
export function Carousel({ items, label }: { items: MediaItem[]; label: string }) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);

  const scrollTo = useCallback((next: number) => {
    const track = trackRef.current;
    if (!track) return;
    const target = Math.max(0, Math.min(items.length - 1, next));
    const slide = track.children[target] as HTMLElement | undefined;
    slide?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
    setIndex(target);
  }, [items.length]);

  // Keep the dots in step when the visitor swipes instead of pressing a button.
  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.find((entry) => entry.isIntersecting);
        if (visible) setIndex(Number((visible.target as HTMLElement).dataset.index ?? 0));
      },
      { root: track, threshold: 0.6 },
    );
    Array.from(track.children).forEach((child) => observer.observe(child));
    return () => observer.disconnect();
  }, [items.length]);

  if (!items.length) return null;
  if (items.length === 1) {
    return (
      <div className="carousel carousel-single">
        <figure className={`carousel-slide carousel-slide-${items[0].kind}`}>
          <Media item={items[0]} sizes="(max-width: 760px) 100vw, 70vw" eager />
          {items[0].caption && <figcaption>{items[0].caption}</figcaption>}
        </figure>
      </div>
    );
  }

  return (
    <div className="carousel" role="group" aria-roledescription="carrossel" aria-label={label}>
      <div className="carousel-track" ref={trackRef}>
        {items.map((item, position) => (
          <figure
            className={`carousel-slide carousel-slide-${item.kind}`}
            key={`${item.src}-${position}`}
            data-index={position}
            aria-label={`${position + 1} de ${items.length}`}
          >
            <Media item={item} sizes="(max-width: 760px) 100vw, 70vw" eager={position === 0} />
            {item.caption && <figcaption>{item.caption}</figcaption>}
          </figure>
        ))}
      </div>

      <button type="button" className="carousel-nav carousel-prev" onClick={() => scrollTo(index - 1)} disabled={index === 0} aria-label="Anterior">‹</button>
      <button type="button" className="carousel-nav carousel-next" onClick={() => scrollTo(index + 1)} disabled={index === items.length - 1} aria-label="Próximo">›</button>

      <div className="carousel-dots">
        {items.map((item, position) => (
          <button
            type="button"
            key={`dot-${item.src}-${position}`}
            className={position === index ? 'is-active' : ''}
            onClick={() => scrollTo(position)}
            aria-label={`Ir para o item ${position + 1}`}
            aria-current={position === index}
          />
        ))}
      </div>
    </div>
  );
}
