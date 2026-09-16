import { useSiteImage, useText } from '../content-context';
import { PageHero } from '../ui';

export function Contact() {
  const text = useText();
  const siteImage = useSiteImage();
  const whatsapp = text('contact.whatsapp');
  const email = text('contact.email', 'reservas@yupara.com.br');

  return (
    <>
      <PageHero
        kicker="contato · vamos conversar"
        image={siteImage('contact.hero')}
        title={<>Seu próximo capítulo<br /><em>começa no rio.</em></>}
      >
        {text('contact.hero.text')}
      </PageHero>

      <section className="contact-page section">
        <div className="section-kicker">01 / fale com a yuparã</div>
        <h2>Vamos começar<br />pelo seu desejo.</h2>
        <p>WhatsApp e e-mail para facilitar a conversa direta com a comunidade.</p>

        <div className="contact-options">
          <div>
            <span className="contact-icon" aria-hidden="true">↗</span>
            <small>WhatsApp</small>
            <strong>{whatsapp || 'Em breve'}</strong>
            <p>O canal direto para tirar dúvidas e planejar sua chegada.</p>
          </div>
          <div>
            <span className="contact-icon" aria-hidden="true">@</span>
            <small>E-mail</small>
            <strong>{email}</strong>
            <p>Escreva para falar sobre datas, grupo e possibilidades.</p>
          </div>
        </div>

        <a className="button button-orange" href={`mailto:${email}`}>
          Enviar um e-mail <span aria-hidden="true">↗</span>
        </a>
      </section>
    </>
  );
}
