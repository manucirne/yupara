import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';
import { Header } from './components';
import { Community, Contact, Home, Hospedagens, Passeios, WhoWeAre } from './pages';

function CurrentPage() {
  const path = window.location.pathname.replace(/\/$/, '') || '/';
  if (path === '/quem-somos') return <WhoWeAre />;
  if (path === '/comunidade') return <Community />;
  if (path === '/passeios') return <Passeios />;
  if (path === '/hospedagens') return <Hospedagens />;
  if (path === '/contato') return <Contact />;
  return <Home />;
}

function Footer() {
  return <footer className="site-footer"><a className="brand footer-brand" href="/"><img className="brand-logo" src="/assets/yuparalogo1.png" alt="" /><span><strong>Yuparã</strong><small>pousada ribeirinha</small></span></a><span>Comunidade Tumbira · Amazonas</span><span>© 2026 Yuparã</span></footer>;
}

function App() {
  return <div className="site-shell"><Header /><main id="top"><CurrentPage /></main><Footer /></div>;
}

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);
