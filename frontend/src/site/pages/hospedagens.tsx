import { useContent, useSiteImage, useText } from '../content-context';
import { Button, PageHero } from '../ui';

export function Hospedagens() {
  const data = useContent();
  const text = useText();
  const siteImage = useSiteImage();
  const lodgings = data?.lodgings ?? [];

  return (
    <>
      <PageHero
        kicker="hospedagens · pousada ribeirinha"
        image={siteImage('lodgings.hero')}
        title={<>Durma no ritmo<br /><em>do rio.</em></>}
      >
        Cada espaço tem seu jeito. Escolha o que combina com a sua viagem.
      </PageHero>

      <section className="lodging section">
        <div className="section-kicker">01 / formas de ficar</div>
        <div className="lodging-content">
          <h2>{text('lodgings.intro.title')}</h2>
          <p>{text('lodgings.intro.text')}</p>
          <div className="lodging-list">
            {lodgings.map((lodging, index) => (
              <article key={lodging.id}>
                <span>{String(index + 1).padStart(2, '0')}</span>
                <h3>{lodging.title}</h3>
                <p>{lodging.description}</p>
                <a className="card-link" href={lodging.route}>
                  Ver detalhes <span aria-hidden="true">↗</span>
                </a>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="lodging-note section">
        <p>Alguma dúvida sobre a acomodação? A gente responde pelo WhatsApp ou por e-mail.</p>
        <Button href="/contato" variant="dark">Perguntar sobre hospedagem</Button>
      </section>
    </>
  );
}
