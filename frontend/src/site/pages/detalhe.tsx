import type { Attribute, ChecklistItem, MediaItem } from '../../api';
import { useContent, useContentState } from '../content-context';
import { Carousel } from '../media';
import { Button, PageHero } from '../ui';

/** Tours and lodgings render the same detail layout, with different labels. */
function DetailPage({
  kicker,
  title,
  description,
  media,
  checklist,
  checklistLabel,
  attributes,
  callTitle,
  callText,
}: {
  kicker: string;
  title: string;
  description: string;
  media: MediaItem[];
  checklist: ChecklistItem[];
  checklistLabel: string;
  attributes: Attribute[];
  callTitle: string;
  callText: string;
}) {
  return (
    <>
      <PageHero kicker={kicker} title={title} image={media[0] ?? null}>{description}</PageHero>

      <section className="section product-detail">
        <Carousel items={media} label={`Mídia de ${title}`} />

        <div className="detail-layout">
          <div className="detail-panel">
            <p className="section-kicker">{checklistLabel}</p>
            <h2>O que está incluso</h2>
            <ul className="checklist">
              {checklist.map((entry) => (
                <li key={entry.label} className={entry.checked ? undefined : 'is-excluded'}>
                  <span aria-hidden="true">{entry.checked ? '✓' : '✕'}</span>
                  {entry.label}
                  <span className="sr-only">{entry.checked ? ' (incluso)' : ' (não incluso)'}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="detail-panel detail-panel-accent">
            <p className="section-kicker">Informações</p>
            <h2>Resumo</h2>
            <ul className="attributes-list">
              {attributes.map((attribute) => (
                <li key={attribute.key}>
                  <strong>{attribute.key}</strong>
                  <span>{attribute.value}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="soft-call section">
        <h2>{callTitle}</h2>
        <p>{callText}</p>
        <Button href="/contato" variant="orange">Falar com a Yuparã</Button>
      </section>
    </>
  );
}

function NotFound({ message, href, label }: { message: string; href: string; label: string }) {
  return (
    <section className="section">
      <h2>{message}</h2>
      <Button href={href}>{label}</Button>
    </section>
  );
}

function useLoadingGuard() {
  const { data, error } = useContentState();
  if (error) {
    return (
      <section className="section">
        <h2>Erro ao carregar</h2>
        <p>{error}</p>
      </section>
    );
  }
  if (!data) return <section className="section"><p>Carregando…</p></section>;
  return null;
}

export function TourDetail({ slug }: { slug: string }) {
  const guard = useLoadingGuard();
  const data = useContent();
  if (guard) return guard;

  const tour = data?.tours.find((item) => item.slug === slug);
  if (!tour) return <NotFound message="Passeio não encontrado" href="/passeios" label="Ver todos os passeios" />;

  return (
    <DetailPage
      kicker={`passeio · ${tour.category}`}
      title={tour.title}
      description={tour.description}
      media={tour.media}
      checklist={[...tour.includes, ...tour.excludes]}
      checklistLabel="Inclui"
      attributes={tour.attributes}
      callTitle="Quer viver essa experiência?"
      callText={tour.description}
    />
  );
}

export function LodgingDetail({ slug }: { slug: string }) {
  const guard = useLoadingGuard();
  const data = useContent();
  if (guard) return guard;

  const lodging = data?.lodgings.find((item) => item.slug === slug);
  if (!lodging) return <NotFound message="Hospedagem não encontrada" href="/hospedagens" label="Ver hospedagens" />;

  return (
    <DetailPage
      kicker="hospedagem"
      title={lodging.title}
      description={lodging.description}
      media={lodging.media}
      checklist={lodging.amenities}
      checklistLabel="Comodidades"
      attributes={lodging.attributes}
      callTitle="Quer conhecer esta opção?"
      callText="Fale com a equipe e vamos encontrar a melhor acomodação para a sua viagem."
    />
  );
}
