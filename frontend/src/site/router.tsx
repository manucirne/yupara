import { SiteLayout } from './layout';
import {
  Community,
  Contact,
  GalleryPage,
  Home,
  Hospedagens,
  LodgingDetail,
  Passeios,
  TourDetail,
  WhoWeAre,
} from './pages';

export function currentPath(): string {
  return window.location.pathname.replace(/\/+$/, '') || '/';
}

/** Routes that moved when products became tours; kept so old links survive. */
const LEGACY_PREFIXES: Record<string, string> = {
  '/produto': '/passeios',
  '/produtos': '/passeios',
  '/hospedagem': '/hospedagens',
};

function resolve(path: string): string {
  const [, head, ...rest] = path.split('/');
  const replacement = LEGACY_PREFIXES[`/${head}`];
  return replacement ? [replacement, ...rest].join('/') : path;
}

function Page({ path }: { path: string }) {
  const [, section, slug] = path.split('/');

  if (section === 'passeios') return slug ? <TourDetail slug={slug} /> : <Passeios />;
  if (section === 'hospedagens') return slug ? <LodgingDetail slug={slug} /> : <Hospedagens />;
  if (section === 'galeria') return <GalleryPage slug={slug || 'home'} />;
  if (section === 'quem-somos') return <WhoWeAre />;
  if (section === 'comunidade') return <Community />;
  if (section === 'contato') return <Contact />;
  return <Home />;
}

export function SiteRouter() {
  const path = resolve(currentPath());
  return (
    <SiteLayout path={path}>
      <Page path={path} />
    </SiteLayout>
  );
}
