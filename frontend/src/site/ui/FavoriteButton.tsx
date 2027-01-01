import { useFavorites } from '../favorites';

/** Marca um passeio para levar ao formulário de contato. */
export function FavoriteButton({ tourId, title }: { tourId: string; title: string }) {
  const favorites = useFavorites();
  const active = favorites.isFavorite(tourId);

  return (
    <button
      type="button"
      className={`favorite-button${active ? ' is-active' : ''}`}
      aria-pressed={active}
      aria-label={active ? `Remover ${title} dos favoritos` : `Adicionar ${title} aos favoritos`}
      onClick={() => favorites.toggle(tourId)}
    >
      <span aria-hidden="true">{active ? '♥' : '♡'}</span>
      <span className="favorite-button-label">{active ? 'Nos favoritos' : 'Favoritar'}</span>
    </button>
  );
}
