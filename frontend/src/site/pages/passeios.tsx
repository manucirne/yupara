import { useState } from 'react';
import { useContent, useSiteImage, useText } from '../content-context';
import { Button, PageHero, SectionHeading, TourCard } from '../ui';

const DAY_OPTIONS = [4, 5, 6, 7, 10];

export function Passeios() {
  const [days, setDays] = useState(4);
  const data = useContent();
  const text = useText();
  const siteImage = useSiteImage();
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

      <section className="planner section">
        <SectionHeading
          kicker="01 / comece pelo tempo"
          title="Quantos dias você quer ficar?"
          aside="Não é um pacote fechado. É um ponto de partida para a conversa."
        />
        <div className="day-picker">
          {DAY_OPTIONS.map((option) => (
            <button
              type="button"
              className={days === option ? 'is-selected' : ''}
              onClick={() => setDays(option)}
              key={option}
              aria-pressed={days === option}
            >
              <strong>{option}</strong>
              <span>{option === 4 ? 'dias' : 'dias ou mais'}</span>
            </button>
          ))}
        </div>
        <p className="planner-note">
          Para {days} dias, a equipe Yuparã ajuda a equilibrar passeios, descanso e deslocamentos.
        </p>
      </section>

      <section className="all-experiences section">
        <SectionHeading
          kicker="02 / escolha suas experiências"
          title="Possibilidades de Tumbira."
          aside="Valores e disponibilidade são confirmados de acordo com a data e o tamanho do grupo."
        />
        <div className="experience-grid">
          {tours.map((tour) => (
            <TourCard
              key={tour.id}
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
        <p>Conte o que você gostaria de viver e a gente ajuda a desenhar um roteiro possível.</p>
        <Button href="/contato" variant="orange">Conversar sobre minha viagem</Button>
      </section>
    </>
  );
}
