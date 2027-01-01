import type { Gallery, Lodging, NavItem, SiteContent, Tour } from '../api';

/**
 * Builds the menu from the content itself.
 *
 * Derived on the client rather than on the server so the admin preview can
 * rebuild it from unsaved edits — rename a tour and the dropdown updates
 * while you type.
 */

/**
 * Duas páginas, não âncoras.
 *
 * Antes eram três entradas com dois comportamentos misturados: duas rolavam
 * para o meio de /quem-somos e uma abria outra página. Pior, os rótulos
 * estavam trocados — 'Nossa história' levava à seção `#historia`, que na
 * página se chama "quem recebe você", enquanto 'Quem recebe você' levava a
 * `#pessoas`. Agora cada item abre uma página pelo topo.
 */
const ABOUT_LINKS = [
  { label: 'Quem recebe você', href: '/quem-somos', featured: false },
  { label: 'A comunidade', href: '/comunidade', featured: false },
];

type Rankable = { status: string; sort_order: number; featured?: boolean };

/** Highlighted items first, then the admin's order. */
function ranked<T extends Rankable>(items: T[], limit: number): { visible: T[]; hasMore: boolean } {
  const published = items
    .filter((item) => item.status === 'published')
    .sort((a, b) => Number(b.featured ?? false) - Number(a.featured ?? false) || a.sort_order - b.sort_order);
  return { visible: published.slice(0, limit), hasMore: published.length > limit };
}

export function buildNavigation(content: SiteContent): NavItem[] {
  const limit = Math.max(1, content.site_settings.nav_max_items);
  const items: NavItem[] = [{ label: 'Início', href: '/', children: [], more_label: null }];

  items.push({ label: 'Quem somos', href: '/quem-somos', children: ABOUT_LINKS, more_label: null });

  const tours = ranked<Tour>(content.tours, limit);
  items.push({
    label: 'Passeios',
    href: '/passeios',
    children: tours.visible.map((tour) => ({ label: tour.title, href: tour.route, featured: tour.featured })),
    more_label: tours.hasMore ? 'Ver todos os passeios' : null,
  });

  const lodgings = ranked<Lodging>(content.lodgings, limit);
  items.push({
    label: 'Hospedagens',
    href: '/hospedagens',
    children: lodgings.visible.map((lodging) => ({ label: lodging.title, href: lodging.route, featured: false })),
    more_label: lodgings.hasMore ? 'Ver todas as hospedagens' : null,
  });

  const galleries = ranked<Gallery>(content.galleries, limit);
  if (galleries.visible.length) {
    items.push({
      label: 'Galeria',
      href: galleries.visible[0].route,
      children: galleries.visible.map((gallery) => ({ label: gallery.title, href: gallery.route, featured: false })),
      more_label: galleries.hasMore ? 'Ver todas as galerias' : null,
    });
  }

  items.push({ label: 'Contato', href: '/contato', children: [], more_label: null });
  return items;
}
