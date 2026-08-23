import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';
import { Header } from './components';
import { AdminPanel } from './admin';
import { Community, Contact, Home, Hospedagens, Passeios, ProductDetail, WhoWeAre, LodgingDetail } from './pages';
import { useOverview, contentBlockMap, siteImageMap } from './use-overview';

function CurrentPage() {
  const path = window.location.pathname.replace(/\/$/, '') || '/';
  if (path === '/admin') return <AdminPanel />;
  if (path.startsWith('/produto/')) return <ProductDetail />;
  if (path.startsWith('/hospedagem/')) return <LodgingDetail />;
  if (path === '/quem-somos') return <WhoWeAre />;
  if (path === '/comunidade') return <Community />;
  if (path === '/passeios') return <Passeios />;
  if (path === '/hospedagens') return <Hospedagens />;
  if (path === '/contato') return <Contact />;
  return <Home />;
}

function Footer() {
  const { data } = useOverview();
  const cb = contentBlockMap(data?.content_blocks ?? []);
  const images = siteImageMap(data?.site_images ?? []);
  const brand = cb['site.brand'] || 'Yuparã';
  const tagline = cb['site.tagline'] || 'pousada ribeirinha';
  const logo = images['site.logo'] || '/assets/yuparalogo1.png';
  return <footer className="site-footer"><a className="brand footer-brand" href="/"><img className="brand-logo" src={logo} alt="" /><span><strong>{brand}</strong><small>{tagline}</small></span></a><span>Comunidade Tumbira · Amazonas</span><span>© 2026 {brand}</span></footer>;
}

function App() {
  const path = window.location.pathname.replace(/\/$/, '') || '/';
  if (path === '/admin') {
    return <AdminPanel />;
  }
  return <div className="site-shell"><Header /><main id="top"><CurrentPage /></main><Footer /></div>;
}

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);
