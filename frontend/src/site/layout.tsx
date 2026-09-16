import type { ReactNode } from 'react';
import { Header } from './header';
import { Footer } from './footer';

export function SiteLayout({ path, children }: { path: string; children: ReactNode }) {
  return (
    <div className="site-shell">
      <Header path={path} />
      <main id="top">{children}</main>
      <Footer />
    </div>
  );
}
