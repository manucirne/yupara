import { useMemo, useState, type FormEvent } from 'react';
import { requests } from '../../api';
import { useContent, useSiteImage, useText } from '../content-context';
import { useFavorites } from '../favorites';
import { PageHero } from '../ui';

type DateMode = 'estimadas' | 'exatas';

type FormState = {
  name: string;
  email: string;
  phone: string;
  people: string;
  nights: string;
  dateMode: DateMode;
  arrival: string;
  departure: string;
  period: string;
  lodging: string;
  diet: string;
  message: string;
  consent: boolean;
  /** Campo-isca escondido: pessoas não veem, robôs preenchem. */
  website: string;
};

const EMPTY_FORM: FormState = {
  name: '',
  email: '',
  phone: '',
  people: '2',
  nights: '4',
  dateMode: 'estimadas',
  arrival: '',
  departure: '',
  period: '',
  lodging: 'indiferente',
  diet: '',
  message: '',
  consent: false,
  website: '',
};

const LODGING_LABELS: Record<string, string> = {
  casa: 'Casa de família',
  pousada: 'Pousada',
  indiferente: 'Quero conhecer as duas opções',
};

/** `2026-07-10` -> `10/07/2026`; o <input type="date"> sempre entrega ISO. */
function formatDate(value: string): string {
  const [year, month, day] = value.split('-');
  return day ? `${day}/${month}/${year}` : value;
}

/**
 * Só dígitos, com o DDI do Brasil quando o número foi escrito sem ele.
 *
 * O campo do admin é texto livre ("(92) 99999-0000"), e o wa.me exige o
 * número internacional puro. Dez ou onze dígitos são DDD + telefone, logo
 * falta o 55; qualquer coisa maior já veio com o país.
 */
function whatsappDigits(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (!digits) return '';
  return digits.length <= 11 ? `55${digits}` : digits;
}

export function Contact() {
  const data = useContent();
  const text = useText();
  const siteImage = useSiteImage();
  const favorites = useFavorites();

  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((current) => ({ ...current, [key]: value }));

  const whatsapp = text('contact.whatsapp');
  const email = text('contact.email', 'reservas@yupara.com.br');
  const phoneDigits = whatsappDigits(whatsapp);

  // Os favoritos guardam só o id; o título vem do conteúdo publicado, então
  // um passeio despublicado simplesmente some da lista em vez de virar um
  // item fantasma na mensagem.
  const chosen = useMemo(
    () => (data?.tours ?? []).filter((tour) => favorites.ids.includes(tour.id)),
    [data?.tours, favorites.ids],
  );

  function buildMessage(): string {
    const lines = ['Olá! Falo pelo site da Yuparã.', ''];
    lines.push(`Nome: ${form.name}`);
    lines.push(`E-mail: ${form.email}`);
    if (form.phone) lines.push(`Telefone: ${form.phone}`);
    lines.push('');

    lines.push(
      form.dateMode === 'exatas'
        ? `Datas: ${form.arrival ? formatDate(form.arrival) : 'a definir'} até ${form.departure ? formatDate(form.departure) : 'a definir'}`
        : `Datas (estimadas): ${form.period || 'a combinar'}`,
    );
    lines.push(`Dias em Tumbira: ${form.nights}`);
    lines.push(`Pessoas: ${form.people}`);
    lines.push(`Hospedagem: ${LODGING_LABELS[form.lodging]}`);
    lines.push(`Restrição alimentar: ${form.diet || 'nenhuma'}`);

    if (chosen.length) {
      lines.push('', 'Passeios favoritos:');
      for (const tour of chosen) lines.push(`- ${tour.title}`);
    }

    if (form.message) lines.push('', 'Mensagem:', form.message);
    return lines.join('\n');
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    // O botão que enviou decide o canal; a validação nativa do <form> já
    // rodou antes de chegarmos aqui.
    const channel = (event.nativeEvent as SubmitEvent).submitter?.getAttribute('value');
    const body = buildMessage();

    // Guarda o pedido para a equipe ver no admin (aba Pedidos). Não espera a
    // resposta: a mensagem pronta abre no mesmo clique.
    requests.saveTripRequest({
      name: form.name,
      email: form.email,
      phone: form.phone,
      channel: channel === 'whatsapp' && phoneDigits ? 'whatsapp' : 'email',
      date_mode: form.dateMode,
      arrival: form.dateMode === 'exatas' ? form.arrival : '',
      departure: form.dateMode === 'exatas' ? form.departure : '',
      period: form.dateMode === 'estimadas' ? form.period : '',
      nights: Math.max(1, Number(form.nights) || 1),
      people: Math.max(1, Number(form.people) || 1),
      lodging: form.lodging as 'pousada' | 'casa' | 'indiferente',
      tour_ids: chosen.map((tour) => tour.id),
      diet: form.diet,
      message: form.message,
      consent: form.consent,
      website: form.website,
    });

    if (channel === 'whatsapp' && phoneDigits) {
      window.open(`https://wa.me/${phoneDigits}?text=${encodeURIComponent(body)}`, '_blank', 'noopener');
      return;
    }
    const subject = `Viagem para Tumbira · ${form.name}`;
    window.location.href = `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  }

  return (
    <>
      <PageHero
        kicker="contato · vamos conversar"
        image={siteImage('contact.hero')}
        title={<>Seu próximo capítulo<br /><em>começa no rio.</em></>}
      >
        {text('contact.hero.text')}
      </PageHero>

      <section className="contact-form section">
        <div className="section-kicker">01 / conte sobre sua viagem</div>
        <h2>{text('contact.form.title', 'Monte seu pedido e mande pra gente.')}</h2>
        <p className="contact-form-intro">
          {text(
            'contact.form.text',
            'Preencha o que já souber — o resto a gente combina na conversa. Sua mensagem sai pronta pelo WhatsApp ou por e-mail.',
          )}
        </p>

        <form className="trip-form" onSubmit={onSubmit} noValidate={false}>
          <fieldset className="form-block">
            <legend>Passeios favoritos</legend>
            {chosen.length ? (
              <>
                <ul className="favorite-chips">
                  {chosen.map((tour) => (
                    <li key={tour.id}>
                      <a href={tour.route}>{tour.title}</a>
                      <button
                        type="button"
                        onClick={() => favorites.remove(tour.id)}
                        aria-label={`Remover ${tour.title} da lista`}
                      >
                        <span aria-hidden="true">×</span>
                      </button>
                    </li>
                  ))}
                </ul>
                <p className="form-hint">
                  <a className="text-link" href="/passeios">Escolher mais passeios</a>
                </p>
              </>
            ) : (
              <p className="form-hint">
                Você ainda não favoritou nenhum passeio.{' '}
                <a className="text-link" href="/passeios">Ver as possibilidades</a>
              </p>
            )}
          </fieldset>

          <fieldset className="form-block">
            <legend>Seus dados</legend>
            <div className="form-grid">
              <label>
                <span>Nome <em aria-hidden="true">*</em></span>
                <input
                  type="text"
                  name="nome"
                  required
                  autoComplete="name"
                  value={form.name}
                  onChange={(event) => set('name', event.target.value)}
                />
              </label>
              <label>
                <span>E-mail <em aria-hidden="true">*</em></span>
                <input
                  type="email"
                  name="email"
                  required
                  autoComplete="email"
                  value={form.email}
                  onChange={(event) => set('email', event.target.value)}
                />
              </label>
              <label>
                <span>Telefone / WhatsApp</span>
                <input
                  type="tel"
                  name="telefone"
                  autoComplete="tel"
                  placeholder="(92) 99999-0000"
                  value={form.phone}
                  onChange={(event) => set('phone', event.target.value)}
                />
              </label>
            </div>
          </fieldset>

          <fieldset className="form-block">
            <legend>Quando e por quanto tempo</legend>

            <div className="mode-picker" role="group" aria-label="Como você prefere informar as datas">
              {(['estimadas', 'exatas'] as DateMode[]).map((mode) => (
                <button
                  type="button"
                  key={mode}
                  className={form.dateMode === mode ? 'is-selected' : ''}
                  aria-pressed={form.dateMode === mode}
                  onClick={() => set('dateMode', mode)}
                >
                  {mode === 'estimadas' ? 'Datas estimadas' : 'Datas exatas'}
                </button>
              ))}
            </div>

            <div className="form-grid">
              {form.dateMode === 'exatas' ? (
                <>
                  <label>
                    <span>Chegada</span>
                    <input
                      type="date"
                      name="chegada"
                      value={form.arrival}
                      onChange={(event) => set('arrival', event.target.value)}
                    />
                  </label>
                  <label>
                    <span>Saída</span>
                    <input
                      type="date"
                      name="saida"
                      min={form.arrival || undefined}
                      value={form.departure}
                      onChange={(event) => set('departure', event.target.value)}
                    />
                  </label>
                </>
              ) : (
                <label className="form-wide">
                  <span>Quando, mais ou menos?</span>
                  <input
                    type="text"
                    name="periodo"
                    placeholder="segunda quinzena de julho"
                    value={form.period}
                    onChange={(event) => set('period', event.target.value)}
                  />
                </label>
              )}
              <label>
                <span>Quantos dias</span>
                <input
                  type="number"
                  name="dias"
                  min={1}
                  max={60}
                  value={form.nights}
                  onChange={(event) => set('nights', event.target.value)}
                />
              </label>
              <label>
                <span>Quantas pessoas</span>
                <input
                  type="number"
                  name="pessoas"
                  min={1}
                  max={60}
                  value={form.people}
                  onChange={(event) => set('people', event.target.value)}
                />
              </label>
            </div>
          </fieldset>

          <fieldset className="form-block">
            <legend>Hospedagem e alimentação</legend>
            <div className="form-grid">
              <label>
                <span>Onde prefere ficar</span>
                <select
                  name="hospedagem"
                  value={form.lodging}
                  onChange={(event) => set('lodging', event.target.value)}
                >
                  {Object.entries(LODGING_LABELS).map(([value, label]) => (
                    <option value={value} key={value}>{label}</option>
                  ))}
                </select>
              </label>
              <label>
                <span>Restrição alimentar</span>
                <input
                  type="text"
                  name="restricao"
                  placeholder="vegetariana, alergia a frutos do mar…"
                  value={form.diet}
                  onChange={(event) => set('diet', event.target.value)}
                />
              </label>
            </div>
            <label className="form-wide">
              <span>Alguma coisa que a gente precise saber?</span>
              <textarea
                name="mensagem"
                rows={5}
                value={form.message}
                onChange={(event) => set('message', event.target.value)}
              />
            </label>
          </fieldset>

          {/* Campo-isca: fora da tela e fora da ordem do Tab. */}
          <label className="form-trap" aria-hidden="true">
            <span>Não preencha este campo</span>
            <input
              type="text"
              name="website"
              tabIndex={-1}
              autoComplete="off"
              value={form.website}
              onChange={(event) => set('website', event.target.value)}
            />
          </label>

          <label className="form-consent">
            <input
              type="checkbox"
              name="consentimento"
              required
              checked={form.consent}
              onChange={(event) => set('consent', event.target.checked)}
            />
            <span>
              Autorizo a Yuparã a guardar estes dados para responder meu pedido. Eles são apagados em até 18 meses, ou
              antes se eu pedir.
            </span>
          </label>

          <div className="form-actions">
            {phoneDigits && (
              <button type="submit" value="whatsapp" className="button button-whatsapp">
                Enviar pelo WhatsApp <span aria-hidden="true">↗</span>
              </button>
            )}
            <button type="submit" value="email" className="button button-orange">
              Enviar por e-mail <span aria-hidden="true">↗</span>
            </button>
          </div>
          <p className="form-hint">
            Guardamos seu pedido e abrimos seu WhatsApp ou seu programa de e-mail com a mensagem já escrita. Você
            confere e envia.
          </p>
        </form>
      </section>

      <section className="contact-page section">
        <div className="section-kicker">02 / fale direto com a yuparã</div>
        <h2>Prefere conversar<br />sem formulário?</h2>
        <p>WhatsApp e e-mail para falar direto com a comunidade.</p>

        <div className="contact-options">
          <div>
            <span className="contact-icon" aria-hidden="true">↗</span>
            <small>WhatsApp</small>
            <strong>
              {phoneDigits ? (
                <a href={`https://wa.me/${phoneDigits}`} target="_blank" rel="noreferrer">{whatsapp}</a>
              ) : (
                'Em breve'
              )}
            </strong>
            <p>O canal direto para tirar dúvidas e planejar sua chegada.</p>
          </div>
          <div>
            <span className="contact-icon" aria-hidden="true">@</span>
            <small>E-mail</small>
            <strong><a href={`mailto:${email}`}>{email}</a></strong>
            <p>Escreva para falar sobre datas, grupo e possibilidades.</p>
          </div>
        </div>
      </section>
    </>
  );
}
