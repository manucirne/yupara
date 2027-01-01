import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/index.css';
import { ContentProvider } from './site/content-context';
import { FavoritesProvider } from './site/favorites';
import { SiteRouter, currentPath } from './site/router';
import { AdminPanel } from './admin';

function App() {
  if (currentPath() === '/admin') return <AdminPanel />;
  return (
    <ContentProvider>
      <FavoritesProvider>
        <SiteRouter />
      </FavoritesProvider>
    </ContentProvider>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
