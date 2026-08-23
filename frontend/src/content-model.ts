export type ThemeColors = {
  primary: string;
  secondary: string;
  background: string;
  surface: string;
  text: string;
  muted: string;
};

export type ChecklistItem = {
  label: string;
  checked: boolean;
};

export type Attribute = {
  key: string;
  value: string;
};

export type Product = {
  id: string;
  slug: string;
  route: string;
  title: string;
  category: string;
  description: string;
  shortDescription: string;
  images: string[];
  attributes: Attribute[];
  includes: ChecklistItem[];
  excludes: ChecklistItem[];
  highlights: string[];
  featured: boolean;
  sortOrder: number;
  status: 'draft' | 'published';
};

export type Person = {
  id: string;
  name: string;
  role: string;
  photo: string;
  bio: string;
  sortOrder: number;
  status: 'draft' | 'published';
};

export type Lodging = {
  id: string;
  slug: string;
  route: string;
  title: string;
  description: string;
  images: string[];
  attributes: Attribute[];
  amenities: ChecklistItem[];
  sortOrder: number;
  status: 'draft' | 'published';
};

export type SiteSettings = {
  brand: string;
  theme: {
    default: ThemeColors;
    current: ThemeColors;
    customized: boolean;
  };
};

export const defaultTheme: ThemeColors = {
  primary: '#2F5B4F',
  secondary: '#DDAE5A',
  background: '#F5F1EA',
  surface: '#FFFFFF',
  text: '#1C1C1C',
  muted: '#6B6B6B',
};

export const siteSettings: SiteSettings = {
  brand: 'Yuparã',
  theme: {
    default: defaultTheme,
    current: defaultTheme,
    customized: false,
  },
};

export type SitePage = {
  slug: string;
  title: string;
  template: 'home' | 'about' | 'products' | 'product-detail' | 'lodging' | 'lodging-detail' | 'contact';
};

export const sitePages: SitePage[] = [
  { slug: '/', title: 'Início', template: 'home' },
  { slug: '/quem-somos', title: 'Quem somos', template: 'about' },
  { slug: '/produtos', title: 'Passeios', template: 'products' },
  { slug: '/hospedagens', title: 'Hospedagens', template: 'lodging' },
  { slug: '/contato', title: 'Contato', template: 'contact' },
];

export const products: Product[] = [
  {
    id: 'focagem-noturna',
    slug: 'focagem-noturna',
    route: '/produto/focagem-noturna',
    title: 'Focagem noturna',
    category: 'rio e floresta',
    description: 'Quando a noite chega, o rio revela outra paisagem. Uma saída guiada para observar a vida que se movimenta no escuro.',
    shortDescription: 'Experiência noturna com observação de fauna e paisagem do rio.',
    images: [
      '/assets/conteudo/passeios/focagem-noturna.jpg',
      '/assets/conteudo/passeios/nascer-do-sol.jpg',
      '/assets/conteudo/galeria/aguas-do-rio-negro.jpg',
    ],
    attributes: [
      { key: 'Duração', value: '1 noite' },
      { key: 'Local', value: 'Tumbira' },
      { key: 'Grupo', value: 'Até 8 pessoas' },
    ],
    includes: [
      { label: 'Guia local', checked: true },
      { label: 'Lanternas', checked: true },
      { label: 'Observação guiada', checked: true },
    ],
    excludes: [
      { label: 'Bebidas extras', checked: false },
      { label: 'Produtos de souvenir', checked: false },
    ],
    highlights: ['Observação noturna', 'Rio Negro', 'Paisagem silenciosa'],
    featured: true,
    sortOrder: 1,
    status: 'published',
  },
  {
    id: 'canoagem',
    slug: 'canoagem',
    route: '/produto/canoagem',
    title: 'Canoagem',
    category: 'água',
    description: 'Remar no silêncio dos igarapés e deixar que o ritmo da água conduza o passeio.',
    shortDescription: 'Canoagem tranquila em águas de rio e igarapés.',
    images: ['/assets/conteudo/passeios/canoagem.jpg', '/assets/conteudo/passeios/praia.jpg', '/assets/conteudo/galeria/aguas-do-rio-negro.jpg'],
    attributes: [
      { key: 'Duração', value: '2 horas' },
      { key: 'Nível', value: 'Iniciante' },
      { key: 'Local', value: 'Rio Negro' },
    ],
    includes: [
      { label: 'Equipamento', checked: true },
      { label: 'Guia', checked: true },
    ],
    excludes: [{ label: 'Refeição', checked: false }],
    highlights: ['Águas calmas', 'Natureza', 'Ritmo lento'],
    featured: false,
    sortOrder: 2,
    status: 'published',
  },
  {
    id: 'pesca-de-piranha',
    slug: 'pesca-de-piranha',
    route: '/produto/pesca-de-piranha',
    title: 'Pesca de piranha',
    category: 'vivência local',
    description: 'Uma atividade tradicional, acompanhada por quem conhece cada curva e cada sinal do rio.',
    shortDescription: 'Experiência tradicional com guia local.',
    images: ['/assets/conteudo/passeios/pesca-de-piranha.jpg', '/assets/conteudo/passeios/praia.jpg'],
    attributes: [
      { key: 'Duração', value: '3 horas' },
      { key: 'Local', value: 'Comunidade' },
      { key: 'Especialidade', value: 'Vivência local' },
    ],
    includes: [
      { label: 'Equipamento', checked: true },
      { label: 'Apoio do local', checked: true },
    ],
    excludes: [{ label: 'Refeição', checked: false }],
    highlights: ['Cultura local', 'Rio e pesca', 'Histórias do lugar'],
    featured: false,
    sortOrder: 3,
    status: 'published',
  },
  {
    id: 'passeio-anavilhanas',
    slug: 'passeio-anavilhanas',
    route: '/produto/passeio-anavilhanas',
    title: 'Passeio Anavilhanas',
    category: 'rio e floresta',
    description: 'Um dia entre ilhas, praias e canais do arquipélago, com a paisagem do Rio Negro como companhia.',
    shortDescription: 'Passeio em ilhas e canais com paisagem de rio.',
    images: ['/assets/conteudo/passeios/passeio-anavilhanas.jpg', '/assets/conteudo/passeios/praia.jpg'],
    attributes: [
      { key: 'Duração', value: '1 dia' },
      { key: 'Local', value: 'Arquipélago' },
      { key: 'Tipo', value: 'Passeio de rio' },
    ],
    includes: [
      { label: 'Barco', checked: true },
      { label: 'Guia', checked: true },
      { label: 'Almoço', checked: true },
    ],
    excludes: [{ label: 'Bebidas extras', checked: false }],
    highlights: ['Ilhas', 'Canais', 'Paisagem ampla'],
    featured: false,
    sortOrder: 4,
    status: 'published',
  },
  {
    id: 'trilha-no-tumbira',
    slug: 'trilha-no-tumbira',
    route: '/produto/trilha-no-tumbira',
    title: 'Trilha no Tumbira',
    category: 'floresta',
    description: 'Caminhar pela mata com guia local e perceber os detalhes que passam despercebidos com pressa.',
    shortDescription: 'Trilha guiada pela floresta com narrativas locais.',
    images: ['/assets/conteudo/passeios/trilha-no-tumbira.jpg', '/assets/conteudo/passeios/passeio-manoel.jpg'],
    attributes: [
      { key: 'Duração', value: '3 horas' },
      { key: 'Nível', value: 'Moderado' },
      { key: 'Local', value: 'Mata local' },
    ],
    includes: [
      { label: 'Guia', checked: true },
      { label: 'Água', checked: true },
    ],
    excludes: [{ label: 'Proteção extra', checked: false }],
    highlights: ['Floresta', 'Guia local', 'Detalhes da mata'],
    featured: false,
    sortOrder: 5,
    status: 'published',
  },
  {
    id: 'oficina-de-artesanato',
    slug: 'oficina-de-artesanato',
    route: '/produto/oficina-de-artesanato',
    title: 'Oficina de artesanato',
    category: 'cultura',
    description: 'Criar junto com um artesão local e levar consigo algo feito com as próprias mãos.',
    shortDescription: 'Presença cultural e criação manual com artesão local.',
    images: ['/assets/conteudo/passeios/oficina-de-artesanato.jpg', '/assets/conteudo/galeria/vida-na-comunidade.jpg'],
    attributes: [
      { key: 'Duração', value: '2 horas' },
      { key: 'Local', value: 'Comunidade' },
      { key: 'Formato', value: 'Mão na massa' },
    ],
    includes: [
      { label: 'Material', checked: true },
      { label: 'Acompanhamento', checked: true },
    ],
    excludes: [{ label: 'Transporte', checked: false }],
    highlights: ['Arte local', 'Criatividade', 'Memória cultural'],
    featured: false,
    sortOrder: 6,
    status: 'published',
  },
  {
    id: 'nascer-do-sol',
    slug: 'nascer-do-sol',
    route: '/produto/nascer-do-sol',
    title: 'Nascer do sol',
    category: 'rio e floresta',
    description: 'Sair cedo, quando o céu começa a clarear e o Rio Negro devolve as primeiras cores do dia.',
    shortDescription: 'Experiência matinal com visão do amanhecer.',
    images: ['/assets/conteudo/passeios/nascer-do-sol.jpg', '/assets/conteudo/galeria/amanhecer-em-tumbira.jpg'],
    attributes: [
      { key: 'Duração', value: '1 manhã' },
      { key: 'Melhor horário', value: 'Amanhecer' },
      { key: 'Local', value: 'Rio Negro' },
    ],
    includes: [
      { label: 'Guia', checked: true },
      { label: 'Ponto de observação', checked: true },
    ],
    excludes: [{ label: 'Refeição', checked: false }],
    highlights: ['Amanhecer', 'Rio', 'Silêncio'],
    featured: false,
    sortOrder: 7,
    status: 'published',
  },
  {
    id: 'pernoite-na-mata',
    slug: 'pernoite-na-mata',
    route: '/produto/pernoite-na-mata',
    title: 'Pernoite na mata',
    category: 'aventura',
    description: 'Uma noite na floresta, com redes, comida e o som do rio fazendo parte da experiência.',
    shortDescription: 'Noite intensa e acolhedora em ambiente de floresta.',
    images: ['/assets/conteudo/passeios/pernoite-na-mata.jpg', '/assets/conteudo/galeria/caminhos-da-floresta.jpg'],
    attributes: [
      { key: 'Duração', value: '1 noite' },
      { key: 'Ideal para', value: 'Aventura leve' },
      { key: 'Local', value: 'Mata' },
    ],
    includes: [
      { label: 'Rede', checked: true },
      { label: 'Apoio da comunidade', checked: true },
    ],
    excludes: [{ label: 'Bebidas extras', checked: false }],
    highlights: ['Floresta', 'Noite', 'Experiência sensorial'],
    featured: false,
    sortOrder: 8,
    status: 'published',
  },
];

export const people: Person[] = [
  {
    id: 'vilson',
    name: 'Vilson',
    role: 'Fundador',
    photo: '/assets/conteudo/comunidade/vilson.jpg',
    bio: 'Uma das pessoas que ajudou a transformar o conhecimento de Tumbira em experiências acolhedoras para quem chega.',
    sortOrder: 1,
    status: 'published',
  },
  {
    id: 'familia',
    name: 'Família Yuparã',
    role: 'Comunidade',
    photo: '/assets/yuparalogo1.png',
    bio: 'A família que recebe visitantes com atenção, conhecimento e hospitality de verdade.',
    sortOrder: 2,
    status: 'published',
  },
];

export const lodgings: Lodging[] = [
  {
    id: 'cabana-ribeirinha',
    slug: 'cabana-ribeirinha',
    route: '/hospedagem/cabana-ribeirinha',
    title: 'Cabana Ribeirinha',
    description: 'Acomodação simples e acolhedora, com proximidade da vida da comunidade.',
    images: ['/assets/conteudo/hospedagens/hero-hospedagens.jpg', '/assets/conteudo/galeria/vida-na-comunidade.jpg'],
    attributes: [
      { key: 'Capacidade', value: '2 pessoas' },
      { key: 'Tipo', value: 'Cabana' },
      { key: 'Ambiente', value: 'Ribeirinho' },
    ],
    amenities: [
      { label: 'Rede', checked: true },
      { label: 'Banheiro compartilhado', checked: true },
      { label: 'Vista para o rio', checked: true },
    ],
    sortOrder: 1,
    status: 'published',
  },
  {
    id: 'pousada-comunitaria',
    slug: 'pousada-comunitaria',
    route: '/hospedagem/pousada-comunitaria',
    title: 'Pousada Comunitária',
    description: 'Conforto básico, acolhimento e experiência real de convívio com a comunidade.',
    images: ['/assets/conteudo/hospedagens/hero-hospedagens.jpg', '/assets/conteudo/galeria/tempo-para-ficar.jpg'],
    attributes: [
      { key: 'Capacidade', value: '4 pessoas' },
      { key: 'Tipo', value: 'Pousada' },
      { key: 'Ambiente', value: 'Comunitário' },
    ],
    amenities: [
      { label: 'Café da manhã', checked: true },
      { label: 'Área comum', checked: true },
      { label: 'Convívio com a comunidade', checked: true },
    ],
    sortOrder: 2,
    status: 'published',
  },
  {
    id: 'pernoite-mata',
    slug: 'pernoite-mata',
    route: '/hospedagem/pernoite-mata',
    title: 'Pernoite na Mata',
    description: 'Uma experiência mais íntima com a floresta e o ritmo da noite no rio.',
    images: ['/assets/conteudo/passeios/pernoite-na-mata.jpg'],
    attributes: [
      { key: 'Capacidade', value: '4 pessoas' },
      { key: 'Tipo', value: 'Experiência de floresta' },
    ],
    amenities: [
      { label: 'Rede', checked: true },
      { label: 'Apoio da comunidade', checked: true },
    ],
    sortOrder: 3,
    status: 'published',
  },
];

export function findProductBySlug(slug: string) {
  return products.find((product) => product.slug === slug || product.route === `/produto/${slug}`) ?? null;
}

export function findLodgingBySlug(slug: string) {
  return lodgings.find((lodging) => lodging.slug === slug || lodging.route === `/hospedagem/${slug}`) ?? null;
}
