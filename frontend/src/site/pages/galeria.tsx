import { useContent } from '../content-context';
import { GalleryGrid } from '../media';
import { Button, SectionHeading } from '../ui';

export function GalleryPage({ slug }: { slug: string }) {
  const data = useContent();
  const gallery = data?.galleries.find((item) => item.slug === slug);

  if (!data) return <section className="section"><p>Carregando…</p></section>;
  if (!gallery) {
    return (
      <section className="section">
        <h2>Galeria não encontrada</h2>
        <Button href="/">Voltar ao início</Button>
      </section>
    );
  }

  return (
    <section className="gallery section gallery-page">
      <SectionHeading kicker="galeria" title={gallery.title} aside={gallery.description} />
      <GalleryGrid items={gallery.items} label={gallery.title} />
    </section>
  );
}
