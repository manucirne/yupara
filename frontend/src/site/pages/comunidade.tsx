import { useSiteImage, useText } from '../content-context';
import { Media } from '../media';
import { Button, PageHero } from '../ui';

export function Community() {
  const text = useText();
  const siteImage = useSiteImage();

  return (
    <>
      <PageHero
        kicker="a comunidade · tumbira"
        image={siteImage('community.hero')}
        title={<>Você não visita Tumbira.<br /><em>Você é recebido.</em></>}
      >
        Uma comunidade ribeirinha que abre suas portas para compartilhar seus saberes, sua paisagem e seu jeito de viver.
      </PageHero>

      <section className="story section">
        <div className="section-kicker">01 / de onde viemos</div>
        <div>
          <h2>{text('community.story.title')}</h2>
          <p>{text('community.story.text')}</p>
          <div className="story-photo">
            <Media item={siteImage('community.photo')} sizes="(max-width: 760px) 100vw, 50vw" />
          </div>
        </div>
      </section>

      <section className="community-quote">
        <p>“{text('community.quote')}”</p>
        <span>— Tumbira, Rio Negro</span>
      </section>

      <section className="community-call section">
        <div>
          <div className="section-kicker">02 / venha conhecer</div>
          <h2>Tem um rio inteiro<br /><em>para atravessar.</em></h2>
        </div>
        <Button href="/passeios" variant="orange">Descubra os passeios</Button>
      </section>
    </>
  );
}
