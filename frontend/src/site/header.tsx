import { useEffect, useMemo, useState } from 'react';
import { useContent, useSiteImage, useText } from './content-context';
import { useFavorites } from './favorites';
import { buildNavigation } from './navigation';
import { Media } from './media';
import type { NavItem } from '../api';

/** Menu built from the content itself — creating a tour lists it here. */
export function Header({ path }: { path: string }) {
  const data = useContent();
  const text = useText();
  const siteImage = useSiteImage();
  const [menuOpen, setMenuOpen] = useState(false);
  const [openSection, setOpenSection] = useState<string | null>(null);
  const favorites = useFavorites();

  const brand = text('site.brand', 'Yuparã');
  const tagline = text('site.tagline', 'pousada ribeirinha');
  const logo = siteImage('site.logo');
  const items = useMemo(() => (data ? buildNavigation(data) : []), [data]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== 'Escape') return;
      setOpenSection(null);
      setMenuOpen(false);
    }
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, []);

  const closeAll = () => {
    setMenuOpen(false);
    setOpenSection(null);
  };

  return (
    <header className="site-header">
      <a className="brand" href="/" onClick={closeAll} aria-label={`${brand}, início`}>
        <Media item={logo} className="brand-logo" sizes="38px" eager />
        <span>
          <strong>{brand}</strong>
          <small>{tagline}</small>
        </span>
      </a>

      <button
        className="menu-toggle"
        type="button"
        aria-label={menuOpen ? 'Fechar menu' : 'Abrir menu'}
        aria-expanded={menuOpen}
        onClick={() => setMenuOpen(!menuOpen)}
      >
        <span />
        <span />
      </button>

      <nav className={menuOpen ? 'main-nav is-open' : 'main-nav'} aria-label="Navegação principal">
        {items.map((item) => (
          <NavEntry
            key={item.href}
            item={item}
            path={path}
            isOpen={openSection === item.href}
            onOpen={(open) => setOpenSection(open ? item.href : null)}
            onNavigate={closeAll}
          />
        ))}

        {favorites.ids.length > 0 && (
          <a className="favorites-badge" href="/contato" onClick={closeAll}>
            <span aria-hidden="true">♥</span>
            <span>
              {favorites.ids.length} {favorites.ids.length === 1 ? 'favorito' : 'favoritos'}
            </span>
          </a>
        )}
      </nav>
    </header>
  );
}

function NavEntry({
  item,
  path,
  isOpen,
  onOpen,
  onNavigate,
}: {
  item: NavItem;
  path: string;
  isOpen: boolean;
  onOpen: (open: boolean) => void;
  onNavigate: () => void;
}) {
  const active = path === item.href || item.children.some((child) => child.href === path);
  const panelId = `nav-${item.href.replace(/\W+/g, '-')}`;

  if (!item.children.length) {
    return (
      <div className="nav-entry">
        <a
          className={active ? 'is-active' : ''}
          href={item.href}
          onClick={onNavigate}
          aria-current={path === item.href ? 'page' : undefined}
        >
          {item.label}
        </a>
      </div>
    );
  }

  return (
    <div
      className={`nav-entry has-children ${isOpen ? 'is-open' : ''}`}
      onMouseEnter={() => onOpen(true)}
      onMouseLeave={() => onOpen(false)}
    >
      <div className="nav-entry-head">
        <a
          className={active ? 'is-active' : ''}
          href={item.href}
          onClick={onNavigate}
          aria-current={path === item.href ? 'page' : undefined}
        >
          {item.label}
        </a>
        <button
          type="button"
          className="nav-caret"
          aria-expanded={isOpen}
          aria-controls={panelId}
          aria-label={`${isOpen ? 'Fechar' : 'Abrir'} lista de ${item.label}`}
          onClick={() => onOpen(!isOpen)}
        >
          <span aria-hidden="true">▾</span>
        </button>
      </div>

      <ul className="nav-panel" id={panelId} hidden={!isOpen}>
        {item.children.map((child) => (
          <li key={child.href}>
            <a href={child.href} onClick={onNavigate} aria-current={path === child.href ? 'page' : undefined}>
              {child.label}
              {child.featured && <em aria-label="destaque"> ·</em>}
            </a>
          </li>
        ))}
        {item.more_label && (
          <li className="nav-panel-more">
            <a href={item.href} onClick={onNavigate}>
              {item.more_label} <span aria-hidden="true">↗</span>
            </a>
          </li>
        )}
      </ul>
    </div>
  );
}
