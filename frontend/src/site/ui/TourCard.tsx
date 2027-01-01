import type { MediaItem } from '../../api';
import { Media } from '../media';
import { FavoriteButton } from './FavoriteButton';

export function TourCard({
  id,
  title,
  category,
  description,
  cover,
  href,
}: {
  id: string;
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
        <FavoriteButton tourId={id} title={title} />
      </div>
      <div className="experience-body">
        <p className="card-label">{category}</p>
        <h3>{title}</h3>
        <p>{description}</p>
        <a className="card-link" href={href}>
          Ver detalhes <span aria-hidden="true">↗</span>
        </a>
      </div>
    </article>
  );
}
