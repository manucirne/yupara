import { useContent, useSiteImage, useText } from '../content-context';
import { backgroundImage, GalleryGrid } from '../media';
import { Button, SectionHeading, TourCard } from '../ui';

export function Home() {
  const data = useContent();
  const text = useText();
  const siteImage = useSiteImage();

  const hero = siteImage('home.hero');
  const tours = data?.tours ?? [];
  const gallery = data?.galleries.find((item) => item.slug === 'home') ?? data?.galleries[0];

  return (
    <>
      <section className="hero" aria-labelledby="hero-title">
        <div
          className="hero-image"
          style={{
            backgroundImage: `linear-gradient(90deg, rgba(15,55,44,.9) 0%, rgba(15,55,44,.55) 48%, rgba(15,55,44,.12) 100%), ${backgroundImage(hero) ?? 'none'}`,
            backgroundPosition: `center, ${hero?.position ?? 'center'}`,
          }}
        />
        <div className="hero-content">
          <p className="eyebrow">{text('home.hero.eyebrow', 'Rio Negro · Amazonas')}</p>
          <h1 id="hero-title">{text('home.hero.title', 'A floresta te espera.')}</h1>
          <p className="hero-copy">{text('home.hero.text')}</p>
          <Button href="/passeios">Conheça os passeios</Button>
        </div>
        <div className="hero-note">
          <span className="line" />
          <span>
            Comunidade Tumbira
            <br />
            Reserva do Desenvolvimento Sustentável do Rio Negro
          </span>
        </div>
        <div className="scroll-hint">
          role para explorar <span aria-hidden="true">↓</span>
        </div>
      </section>

      <section className="intro section">
        <div className="section-kicker">01 / a experiência</div>
        <div className="intro-copy">
          <h2>{text('home.intro.title')}</h2>
          <p>{text('home.intro.text')}</p>
          <Button href="/quem-somos" variant="dark">Conheça a comunidade</Button>
        </div>
      </section>

      <section className="benefits section" aria-label="Por que viajar com a Yuparã">
        {[1, 2, 3].map((index) => (
          <article className="benefit" key={index}>
            <span className="benefit-number">0{index}</span>
            <h3>{text(`home.benefit${index}.title`)}</h3>
            <p>{text(`home.benefit${index}.text`)}</p>
          </article>
        ))}
      </section>

      <section className="home-experiences section">
        <SectionHeading
          kicker="02 / do seu jeito"
          title={text('home.tours.title', 'Um roteiro que se monta com você.')}
          aside={text('home.tours.text')}
        />
        <div className="experience-preview">
          {tours.slice(0, 3).map((tour) => (
            <TourCard
              key={tour.id}
              id={tour.id}
              title={tour.title}
              category={tour.category}
              description={tour.description}
              cover={tour.media[0] ?? null}
              href={tour.route}
            />
          ))}
        </div>
        <Button href="/passeios" variant="orange">Ver todas as possibilidades</Button>
      </section>

      {gallery && (
        <section className="gallery section" aria-labelledby="gallery-title">
          <SectionHeading
            kicker="03 / um pouco de tumbira"
            title={<span id="gallery-title">{gallery.title}</span>}
            aside={gallery.description}
          />
          <GalleryGrid items={gallery.items} label={gallery.title} />
        </section>
      )}
    </>
  );
}
