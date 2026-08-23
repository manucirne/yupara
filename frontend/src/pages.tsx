import { useState, type CSSProperties } from 'react';
import { gallery } from './data';
import { Button, ExperienceCard, PageHero } from './components';
import { useOverview, contentBlockMap, siteImage } from './use-overview';

export function Home() {
  const { data } = useOverview();
  const cb = contentBlockMap(data?.content_blocks ?? []);
  const t = (key: string, fallback: string) => cb[key] || fallback;
  const hero = siteImage(data?.site_images ?? [], 'home.hero', '/assets/conteudo/home/hero-rio-negro.jpg');
  const products = (data?.products ?? []).filter((p) => p.status === 'published').sort((a, b) => a.sort_order - b.sort_order);

  return <><section className="hero" aria-labelledby="hero-title"><div className="hero-image" style={{ background: `linear-gradient(90deg, rgba(15, 55, 44, .9) 0%, rgba(15, 55, 44, .55) 48%, rgba(15, 55, 44, .12) 100%), url('${hero.value}') ${hero.position} / cover no-repeat` }} /><div className="hero-content"><p className="eyebrow">{t('home.hero.eyebrow', 'Rio Negro · Amazonas')}</p><h1 id="hero-title">{t('home.hero.title', 'A floresta te espera.')}</h1><p className="hero-copy">{t('home.hero.text', 'Tumbira é um lugar para sair do caminho conhecido e encontrar outro jeito de estar no mundo.')}</p><Button href="/passeios">Conheça os passeios</Button></div><div className="hero-note"><span className="line" /><span>Comunidade Tumbira<br />Reserva do Desenvolvimento Sustentável do Rio Negro</span></div><div className="scroll-hint">role para explorar <span>↓</span></div></section>
    <section className="intro section"><div className="section-kicker">01 / a experiência</div><div className="intro-copy"><h2>{t('home.intro.title', 'Uma viagem que começa muito antes de chegar.')}</h2><p>{t('home.intro.text', 'Em Tumbira, o tempo se mede pelo rio. Você chega de barco, atravessa a mata, conhece as pessoas e deixa a pressa na margem.')}</p><Button href="/quem-somos" variant="dark">Conheça a comunidade</Button></div></section>
    <section className="benefits section" aria-label="Por que viajar com a Yuparã"><article className="benefit"><span className="benefit-number">01</span><h3>{t('home.benefit1.title', 'Direto com a comunidade')}</h3><p>{t('home.benefit1.text', 'Sua viagem fortalece quem vive e cuida de Tumbira.')}</p></article><article className="benefit"><span className="benefit-number">02</span><h3>{t('home.benefit2.title', 'Você escolhe o ritmo')}</h3><p>{t('home.benefit2.text', 'Combine dias, passeios e formas de hospedagem com liberdade.')}</p></article><article className="benefit"><span className="benefit-number">03</span><h3>{t('home.benefit3.title', 'Chegada sem complicação')}</h3><p>{t('home.benefit3.text', 'A gente organiza o translado de Manaus até a comunidade.')}</p></article></section>
    <section className="home-experiences section"><div className="section-heading"><div><div className="section-kicker">02 / do seu jeito</div><h2>Um roteiro que se monta com você.</h2></div><p>Mais de quinze possibilidades para combinar, sem pacotes engessados.</p></div><div className="experience-preview">{products.slice(0, 3).map((item) => <ExperienceCard item={{ title: item.title, category: item.category, description: item.description, image: item.images[0] }} key={item.id} />)}</div><Button href="/passeios" variant="orange">Ver todas as possibilidades</Button></section>
    <section className="gallery section" aria-labelledby="gallery-title"><div className="section-heading"><div><div className="section-kicker">03 / um pouco de tumbira</div><h2 id="gallery-title">O lugar, sem filtro.</h2></div><p>Imagens de quem já viveu esse caminho.</p></div><div className="gallery-grid">{gallery.map(([image, caption], index) => <figure className={`gallery-item gallery-item-${index + 1}`} key={image}><img src={image} alt={caption} loading="lazy" /><figcaption>{caption}</figcaption></figure>)}</div></section>
  </>;
}

export function Community() {
  const { data } = useOverview();
  const hero = siteImage(data?.site_images ?? [], 'community.hero', '/assets/conteudo/comunidade/hero-comunidade.jpg');
  return <><PageHero kicker="a comunidade · tumbira" image={hero.value} position={hero.position} title={<>Você não visita Tumbira.<br /><em>Você é recebido.</em></>}>Uma comunidade ribeirinha que abre suas portas para compartilhar seus saberes, sua paisagem e seu jeito de viver.</PageHero><section className="story section"><div className="section-kicker">01 / de onde viemos</div><div><h2>Turismo que nasce de dentro.</h2><p>A Yuparã é feita pelos donos do negócio, pelas famílias e pelos moradores de Tumbira. Cada experiência é conduzida por quem conhece o território e sabe contar suas histórias.</p><p>A renda da viagem fica na comunidade, circulando entre as pessoas e ajudando a manter viva a floresta que nos abriga.</p></div></section><section className="community-quote"><p>“Aqui a gente recebe as pessoas como recebe um amigo: mostrando a nossa casa com cuidado.”</p><span>— Tumbira, Rio Negro</span></section><section className="community-call section"><div><div className="section-kicker">02 / venha conhecer</div><h2>Tem um rio inteiro<br /><em>para atravessar.</em></h2></div><Button href="/passeios" variant="orange">Descubra os passeios</Button></section></>;
}

export function WhoWeAre() {
  const { data } = useOverview();
  const cb = contentBlockMap(data?.content_blocks ?? []);
  const t = (key: string, fallback: string) => cb[key] || fallback;
  const heroImage = siteImage(data?.site_images ?? [], 'about.hero', '/assets/yuparalogo1.png');
  const vilson = (data?.people ?? []).find((p) => p.id === 'vilson');

  return <><section className="who-hero"><div className="who-brand"><img src={heroImage.value} style={{ objectPosition: heroImage.position }} alt="Yuparã, pousada ribeirinha na Amazônia" /></div><div className="who-intro"><p className="eyebrow">quem somos nós · yuparã</p><h1>{t('about.hero.title', 'Uma família que conhece o caminho.')}</h1><p>{t('about.hero.text', 'Somos a família que criou a Yuparã para receber você em Tumbira.')}</p></div></section><section className="who-story section"><div className="section-kicker">01 / quem recebe você</div><div className="who-story-copy"><h2>{t('about.story.title', 'Yuparã é uma empresa familiar de Tumbira.')}</h2><p>{t('about.story.text', 'Tumbira é a comunidade inteira. A Yuparã é a empresa da nossa família, criada por moradores que conhecem as águas, os caminhos, os tempos do rio e as histórias que fazem este lugar ser o que é.')}</p><p>Vamos hospedar você, apresentar a comunidade e mostrar as belezas do Rio Negro e da cultura ribeirinha com o cuidado de quem abre a própria casa.</p></div></section><section className="vilson-section"><div className="vilson-photo"><img src={vilson?.photo ?? '/assets/conteudo/comunidade/vilson.jpg'} style={{ objectPosition: vilson?.photo_position ?? 'center' }} alt={vilson?.name ?? 'Vilson, um dos criadores da Yuparã'} /></div><div className="vilson-copy"><div className="section-kicker">02 / uma das pessoas por trás da yuparã</div><h2>Este é o {vilson?.name ?? 'Vilson'}.</h2><p>{vilson?.bio ?? 'Ele é uma das pessoas que criou a Yuparã e ajuda a transformar o conhecimento de Tumbira em experiências para quem chega.'}</p></div></section><section className="community-quote"><p>“A gente quer mostrar Tumbira do jeito que ela é: viva, acolhedora e cheia de caminhos.”</p><span>— Família Yuparã, Tumbira</span></section><section className="community-call section"><div><div className="section-kicker">03 / venha conhecer</div><h2>Tem um rio inteiro<br /><em>para atravessar.</em></h2></div><Button href="/passeios" variant="orange">Descubra os passeios</Button></section></>;
}

export function Passeios() {
  const [days, setDays] = useState(4);
  const { data } = useOverview();
  const hero = siteImage(data?.site_images ?? [], 'passeios.hero', '/assets/conteudo/passeios/hero-passeios.jpg');
  const products = (data?.products ?? []).filter((p) => p.status === 'published').sort((a, b) => a.sort_order - b.sort_order);

  return <><PageHero kicker="passeios · possibilidades" image={hero.value} position={hero.position} title={<>Escolha o que<br /><em>faz sentido para você.</em></>}>A partir de 4 dias e 3 noites, você combina as experiências, os dias de rio e o jeito de se hospedar.</PageHero><section className="planner section"><div className="section-heading"><div><div className="section-kicker">01 / comece pelo tempo</div><h2>Quantos dias você quer ficar?</h2></div><p>Não é um pacote fechado. É um ponto de partida para a conversa.</p></div><div className="day-picker">{[4, 5, 6, 7, 10].map((option) => <button type="button" className={days === option ? 'is-selected' : ''} onClick={() => setDays(option)} key={option}><strong>{option}</strong><span>{option === 4 ? 'dias' : 'dias ou mais'}</span></button>)}</div><p className="planner-note">Para {days} dias, a equipe Yuparã ajuda a equilibrar passeios, descanso e deslocamentos.</p></section><section className="all-experiences section"><div className="section-heading"><div><div className="section-kicker">02 / escolha suas experiências</div><h2>Possibilidades de Tumbira.</h2></div><p>Valores e disponibilidade são confirmados de acordo com a data e o tamanho do grupo.</p></div><div className="experience-grid">{products.map((item) => <article key={item.id} className="experience-card"><div className="experience-image" style={{ backgroundImage: `url(${item.images[0]})` }} /><div className="experience-body"><p className="card-label">{item.category}</p><h3>{item.title}</h3><p>{item.description}</p><a className="card-link" href={item.route}>Tenho interesse <span>↗</span></a></div></article>)}</div></section><section className="soft-call section"><h2>Não precisa decidir tudo agora.</h2><p>Conte o que você gostaria de viver e a gente ajuda a desenhar um roteiro possível.</p><Button href="/contato" variant="orange">Conversar sobre minha viagem</Button></section></>;
}

export function Hospedagens() {
  const { data } = useOverview();
  const cb = contentBlockMap(data?.content_blocks ?? []);
  const t = (key: string, fallback: string) => cb[key] || fallback;
  const hero = siteImage(data?.site_images ?? [], 'lodgings.hero', '/assets/conteudo/hospedagens/hero-hospedagens.jpg');
  const lodgings = (data?.lodgings ?? []).filter((l) => l.status === 'published').sort((a, b) => a.sort_order - b.sort_order);

  return <><PageHero kicker="hospedagens · pousada ribeirinha" image={hero.value} position={hero.position} title={<>Durma no ritmo<br /><em>do rio.</em></>}>Estamos organizando as opções de hospedagem em Tumbira. Em breve, você poderá conhecer cada espaço e escolher o que combina com a sua viagem.</PageHero><section className="lodging section"><div className="section-kicker">01 / formas de ficar</div><div className="lodging-content"><h2>{t('lodgings.intro.title', 'Mais que um lugar para dormir.')}</h2><p>{t('lodgings.intro.text', 'A hospedagem faz parte da experiência. É onde a conversa continua depois do passeio, onde se prova a comida da casa e onde o dia começa com o som da comunidade.')}</p><div className="lodging-list">{lodgings.map((item) => <article key={item.id}><span>{String(item.sort_order).padStart(2, '0')}</span><h3>{item.title}</h3><p>{item.description}</p><a className="card-link" href={item.route}>Ver detalhes <span>↗</span></a></article>)}</div></div></section><section className="lodging-note section"><p>As fotos e detalhes de cada acomodação entram aqui assim que estiverem prontos.</p><Button href="/contato" variant="dark">Perguntar sobre hospedagem</Button></section></>;
}

export function Contact() {
  const { data } = useOverview();
  const cb = contentBlockMap(data?.content_blocks ?? []);
  const t = (key: string, fallback: string) => cb[key] || fallback;
  const hero = siteImage(data?.site_images ?? [], 'contact.hero', '/assets/conteudo/contato/hero-contato.jpg');
  const whatsapp = cb['contact.whatsapp'];
  const email = t('contact.email', 'reservas@yupara.com.br');

  return <><PageHero kicker="contato · vamos conversar" image={hero.value} position={hero.position} title={<>Seu próximo capítulo<br /><em>começa no rio.</em></>}>{t('contact.hero.text', 'Conte quando você quer vir. A gente responde com calma, tira suas dúvidas e monta uma experiência possível para você.')}</PageHero><section className="contact-page section"><div className="section-kicker">01 / fale com a yuparã</div><h2>Vamos começar<br />pelo seu desejo.</h2><p>WhatsApp e e-mail para facilitar a conversa direta com a comunidade.</p><div className="contact-options"><div><span className="contact-icon">↗</span><small>WhatsApp</small><strong>{whatsapp || 'Em breve'}</strong><p>O canal direto para tirar dúvidas e planejar sua chegada.</p></div><div><span className="contact-icon">@</span><small>E-mail</small><strong>{email}</strong><p>Escreva para falar sobre datas, grupo e possibilidades.</p></div></div><a className="button button-orange" href={`mailto:${email}`}>Enviar um e-mail <span>↗</span></a></section></>;
}

export function ProductDetail() {
  const slug = window.location.pathname.replace('/produto/', '');
  const { data, error } = useOverview();
  if (error) return <section className="section"><h2>Erro ao carregar</h2><p>{error}</p></section>;
  if (!data) return <section className="section"><p>Carregando...</p></section>;
  const product = data.products.find((p) => p.slug === slug);
  if (!product) {
    return <section className="section"><h2>Produto não encontrado</h2><Button href="/produtos">Voltar para passeios</Button></section>;
  }

  return <>
    <PageHero kicker={`produto · ${product.category}`} image={product.images[0]} title={<>{product.title}</>}>{product.description}</PageHero>
    <section className="section product-detail">
      <div className="media-strip" aria-label="Galeria do produto">
        {product.images.map((image, index) => <figure className="media-card" key={`${product.id}-${image}`} style={{ '--media-index': index + 1 } as CSSProperties}><img src={image} alt={`${product.title} ${index + 1}`} loading="lazy" /></figure>)}
      </div>
      <div className="detail-layout">
        <div className="detail-panel">
          <p className="section-kicker">Inclui</p>
          <h2>O que está incluso</h2>
          <ul className="checklist">{product.includes.map((item) => <li key={item.label}><span>{item.checked ? '✓' : '•'}</span>{item.label}</li>)}</ul>
        </div>
        <div className="detail-panel detail-panel-accent">
          <p className="section-kicker">Informações</p>
          <h2>Resumo da experiência</h2>
          <ul className="attributes-list">{product.attributes.map((attribute) => <li key={attribute.key}><strong>{attribute.key}</strong><span>{attribute.value}</span></li>)}</ul>
        </div>
      </div>
    </section>
    <section className="soft-call section"><h2>Quer viver essa experiência?</h2><p>{product.description}</p><Button href="/contato" variant="orange">Falar com a Yuparã</Button></section>
  </>;
}

export function LodgingDetail() {
  const slug = window.location.pathname.replace('/hospedagem/', '');
  const { data, error } = useOverview();
  if (error) return <section className="section"><h2>Erro ao carregar</h2><p>{error}</p></section>;
  if (!data) return <section className="section"><p>Carregando...</p></section>;
  const lodging = data.lodgings.find((l) => l.slug === slug);
  if (!lodging) {
    return <section className="section"><h2>Hospedagem não encontrada</h2><Button href="/hospedagens">Voltar para hospedagens</Button></section>;
  }

  return <>
    <PageHero kicker="hospedagem" image={lodging.images[0]} title={<>{lodging.title}</>}>{lodging.description}</PageHero>
    <section className="section product-detail">
      <div className="media-strip" aria-label="Galeria da hospedagem">
        {lodging.images.map((image, index) => <figure className="media-card" key={`${lodging.id}-${image}`} style={{ '--media-index': index + 1 } as CSSProperties}><img src={image} alt={`${lodging.title} ${index + 1}`} loading="lazy" /></figure>)}
      </div>
      <div className="detail-layout">
        <div className="detail-panel">
          <p className="section-kicker">Comodidades</p>
          <h2>O que você encontra</h2>
          <ul className="checklist">{lodging.amenities.map((item) => <li key={item.label}><span>{item.checked ? '✓' : '•'}</span>{item.label}</li>)}</ul>
        </div>
        <div className="detail-panel detail-panel-accent">
          <p className="section-kicker">Detalhes</p>
          <h2>Sobre a acomodação</h2>
          <ul className="attributes-list">{lodging.attributes.map((attribute) => <li key={attribute.key}><strong>{attribute.key}</strong><span>{attribute.value}</span></li>)}</ul>
        </div>
      </div>
    </section>
    <section className="soft-call section"><h2>Quer conhecer esta opção?</h2><p>Fale com a equipe e vamos encontrar a melhor acomodação para a sua viagem.</p><Button href="/contato" variant="orange">Perguntar sobre hospedagem</Button></section>
  </>;
}

