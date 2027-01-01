import { useContent, useSiteImage, useText } from '../content-context';
import { Media } from '../media';
import { Button } from '../ui';

export function WhoWeAre() {
  const data = useContent();
  const text = useText();
  const siteImage = useSiteImage();
  const people = data?.people ?? [];

  return (
    <>
      <section className="who-hero">
        <div className="who-brand">
          <Media item={siteImage('about.hero')} sizes="(max-width: 760px) 66vw, 500px" eager />
        </div>
        <div className="who-intro">
          <p className="eyebrow">quem somos nós · yuparã</p>
          <h1>{text('about.hero.title')}</h1>
          <p>{text('about.hero.text')}</p>
        </div>
      </section>

      <section className="who-story section" id="historia">
        <div className="section-kicker">01 / quem recebe você</div>
        <div className="who-story-copy">
          <h2>{text('about.story.title')}</h2>
          <p>{text('about.story.text')}</p>
        </div>
      </section>

      <section className="people section" id="pessoas">
        <div className="section-kicker">02 / as pessoas por trás da yuparã</div>
        <div className="people-list">
          {people.map((person) => (
            <article className="person" key={person.id}>
              <div className="person-photo">
                <Media item={person.photo} sizes="(max-width: 760px) 100vw, 380px" />
              </div>
              <div className="person-copy">
                <p className="card-label">{person.role}</p>
                <h3>{person.name}</h3>
                <p>{person.bio}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="community-call section">
        <div>
          <div className="section-kicker">03 / venha conhecer</div>
          <h2>Tem um rio inteiro<br /><em>para atravessar.</em></h2>
        </div>
        <Button href="/passeios" variant="orange">Descubra os passeios</Button>
      </section>
    </>
  );
}
