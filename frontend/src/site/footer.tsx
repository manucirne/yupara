import { useSiteImage, useText } from './content-context';
import { Media } from './media';

export function Footer() {
  const text = useText();
  const siteImage = useSiteImage();
  const brand = text('site.brand', 'Yuparã');

  return (
    <footer className="site-footer">
      <a className="brand footer-brand" href="/">
        <Media item={siteImage('site.logo')} className="brand-logo" sizes="38px" />
        <span>
          <strong>{brand}</strong>
          <small>{text('site.tagline', 'pousada ribeirinha')}</small>
        </span>
      </a>
      <span>{text('site.location', 'Comunidade Tumbira · Amazonas')}</span>
      <span>© {new Date().getFullYear()} {brand}</span>
    </footer>
  );
}
