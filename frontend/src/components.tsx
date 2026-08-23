import { useState, type ReactNode } from 'react';
import type { Experience } from './data';
import { useOverview, contentBlockMap, siteImageMap } from './use-overview';

export function Header() {
  const [menuOpen, setMenuOpen] = useState(false);
  const closeMenu = () => setMenuOpen(false);
  const currentPath = window.location.pathname.replace(/\/$/, '') || '/';
  const { data } = useOverview();
  const cb = contentBlockMap(data?.content_blocks ?? []);
  const images = siteImageMap(data?.site_images ?? []);
  const brand = cb['site.brand'] || 'Yuparã';
  const tagline = cb['site.tagline'] || 'pousada ribeirinha';
  const logo = images['site.logo'] || '/assets/yuparalogo1.png';
  const menuItems = [
    { href: '/', label: 'Início' },
    { href: '/quem-somos', label: 'Quem somos' },
    { href: '/passeios', label: 'Passeios' },
    { href: '/hospedagens', label: 'Hospedagens' },
    { href: '/contato', label: 'Contato' },
  ];
  return <header className="site-header">
    <a className="brand" href="/" onClick={closeMenu} aria-label={`${brand}, início`}><img className="brand-logo" src={logo} alt="" /><span><strong>{brand}</strong><small>{tagline}</small></span></a>
    <button className="menu-toggle" type="button" aria-label="Abrir menu" aria-expanded={menuOpen} onClick={() => setMenuOpen(!menuOpen)}><span /><span /></button>
    <nav className={menuOpen ? 'main-nav is-open' : 'main-nav'} aria-label="Navegação principal">
      {menuItems.map((item) => <a className={currentPath === item.href ? 'is-active' : ''} href={item.href} onClick={closeMenu} aria-current={currentPath === item.href ? 'page' : undefined} key={item.href}>{item.label}</a>)}
    </nav>
  </header>;
}

export function Button({ href, children, variant = 'light' }: { href: string; children: ReactNode; variant?: string }) {
  return <a className={`button button-${variant}`} href={href}>{children} <span>↗</span></a>;
}

export function ExperienceCard({ item }: { item: Experience }) {
  return <article className="experience-card"><div className="experience-image" style={{ backgroundImage: `url(${item.image})` }} /><div className="experience-body"><p className="card-label">{item.category}</p><h3>{item.title}</h3><p>{item.description}</p><a className="card-link" href="/contato">Tenho interesse <span>↗</span></a></div></article>;
}

export function PageHero({ kicker, title, children, image, position = 'center' }: { kicker: string; title: ReactNode; children: ReactNode; image?: string; position?: string }) {
  return <section className="page-hero" style={image ? { backgroundImage: `linear-gradient(90deg, rgba(15,55,44,.9), rgba(15,55,44,.45)), url(${image})`, backgroundPosition: `center, ${position}` } : undefined}><div className="page-hero-inner"><p className="eyebrow">{kicker}</p><h1>{title}</h1><p>{children}</p></div></section>;
}

