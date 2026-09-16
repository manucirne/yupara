import type { MediaItem } from '../../api';
import { Media } from '../media';

export function TourCard({
  title,
  category,
  description,
  cover,
  href,
}: {
  title: string;
  category: string;
  description: string;
  cover: MediaItem | null;
  href: string;
}) {
  return (
    <article className="experience-card">
      <div className="experience-image">
        <Media item={cover} sizes="(max-width: 760px) 100vw, 33vw" />
      </div>
      <div className="experience-body">
        <p className="card-label">{category}</p>
        <h3>{title}</h3>
        <p>{description}</p>
        <a className="card-link" href={href}>
          Tenho interesse <span aria-hidden="true">↗</span>
        </a>
      </div>
    </article>
  );
}
