import { useContent, useSiteImage, useText } from '../content-context';
import { useFavorites } from '../favorites';
import { Button, PageHero, SectionHeading, TourCard } from '../ui';

export function Passeios() {
  const data = useContent();
  const text = useText();
  const siteImage = useSiteImage();
  const favorites = useFavorites();
  const tours = data?.tours ?? [];

  return (
    <>
      <PageHero
        kicker="passeios · possibilidades"
        image={siteImage('tours.hero')}
        title={<>Escolha o que<br /><em>faz sentido para você.</em></>}
      >
        {text('tours.hero.text')}
      </PageHero>

      <section className="all-experiences section">
        <SectionHeading
          kicker="01 / escolha suas experiências"
          title="Possibilidades de Tumbira."
          aside="Marque com ♡ o que te interessa. A lista fica guardada e vai junto quando você falar com a gente."
        />
        <div className="experience-grid">
          {tours.map((tour) => (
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
      </section>

      <section className="soft-call section">
        <h2>Não precisa decidir tudo agora.</h2>
        <p>
          {favorites.ids.length
            ? `Você já favoritou ${favorites.ids.length} ${favorites.ids.length === 1 ? 'passeio' : 'passeios'}. Leve essa lista para a conversa.`
            : 'Conte o que você gostaria de viver e a gente ajuda a desenhar um roteiro possível.'}
        </p>
        <Button href="/contato" variant="orange">Conversar sobre minha viagem</Button>
      </section>
    </>
  );
}
