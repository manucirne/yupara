"""Default content for a fresh install.

This is the template's starting point: a working site someone can open, look
at, and then edit in the admin. Media paths point at the files shipped under
`frontend/public/media/`.
"""
from __future__ import annotations

from app.config import IMAGE_WIDTHS
from app.models.content import (
    Attribute,
    ChecklistItem,
    ContentBlock,
    Gallery,
    Lodging,
    Person,
    SiteImage,
    Tour,
)
from app.models.media import MediaItem
from app.models.site import SiteSettings, SiteTheme, ThemeColors


def img(src: str, alt: str = '', position: str = 'center') -> MediaItem:
    return MediaItem(kind='image', src=src, widths=list(IMAGE_WIDTHS), alt=alt, position=position)


def tour_image(slug: str, alt: str) -> MediaItem:
    return img(f'/media/passeios/{slug}/{slug}.jpg', alt)


def default_theme() -> ThemeColors:
    return ThemeColors(
        primary='#2F5B4F',
        secondary='#DDAE5A',
        background='#F5F1EA',
        surface='#FFFFFF',
        text='#1C1C1C',
        muted='#6B6B6B',
    )


def seed_site_settings() -> SiteSettings:
    return SiteSettings(
        brand='Yuparã',
        theme=SiteTheme(default=default_theme(), current=default_theme(), customized=False),
    )


# (slug, title, category, description, featured)
TOURS: list[tuple[str, str, str, str, bool]] = [
    ('focagem-noturna', 'Focagem noturna', 'rio e floresta', 'Quando a noite chega, o rio revela outra paisagem. Uma saída guiada para observar a vida que se movimenta no escuro.', True),
    ('canoagem', 'Canoagem', 'água', 'Remar no silêncio dos igarapés e deixar que o ritmo da água conduza o passeio.', True),
    ('pesca-de-piranha', 'Pesca de piranha', 'vivência local', 'Uma atividade tradicional, acompanhada por quem conhece cada curva e cada sinal do rio.', False),
    ('passeio-anavilhanas', 'Passeio Anavilhanas', 'rio e floresta', 'Um dia entre ilhas, praias e canais do arquipélago, com a paisagem do Rio Negro como companhia.', True),
    ('passeio-manoel', 'Passeio de trator', 'trilha', 'Uma trilha diferente, feita no trator, com histórias do caminho e tempo para olhar a mata.', False),
    ('trilha-no-tumbira', 'Trilha no Tumbira', 'floresta', 'Caminhar pela mata com guia local e perceber os detalhes que passam despercebidos com pressa.', False),
    # Texto do Vilson (WhatsApp, 29/09/2026): botos, oficina de cosméticos e aldeia
    # indígena, sem Sumaúma. O slug fica igual porque é a pasta das fotos e a URL.
    ('boto-sumauma-oficina', 'Acajatuba: botos, oficina e aldeia', 'dia completo', 'Um dia completo em Acajatuba, com encontro com os botos, oficina de cosméticos e visita a uma aldeia indígena.', False),
    ('novo-airao-artesanato', 'Novo Airão e artesanato', 'cultura', 'Um dia para conhecer Novo Airão, descobrir o artesanato local e almoçar pelo caminho.', False),
    ('praia', 'Praia', 'água', 'Um dia de rio aberto, areia e descanso. O destino pode mudar conforme a estação.', False),
    ('nascer-do-sol', 'Nascer do sol', 'rio e floresta', 'Sair cedo, quando o céu começa a clarear e o Rio Negro devolve as primeiras cores do dia.', True),
    ('oficina-de-artesanato', 'Oficina de artesanato', 'cultura', 'Criar junto com um artesão local e levar consigo algo feito com as próprias mãos.', False),
    ('pernoite-na-mata', 'Pernoite na mata', 'aventura', 'Uma noite na floresta, com redes, comida e o som do rio fazendo parte da experiência.', False),
    ('oficina-de-ervas-medicinais', 'Oficina de ervas medicinais', 'saberes locais', 'Conhecer ervas, usos e conhecimentos que atravessam gerações na comunidade.', False),
    ('encontro-das-aguas', 'Encontro das águas', 'rio', 'Observar o encontro de diferentes águas e a imensidão que se abre ao redor do barco.', False),
    ('caiaque', 'Caiaque', 'água', 'Uma forma íntima de explorar as margens, com aluguel e acompanhamento local.', False),
]

DEFAULT_INCLUDES = [
    ChecklistItem(label='Guia local', checked=True),
    ChecklistItem(label='Transporte na comunidade', checked=True),
]
DEFAULT_EXCLUDES = [
    ChecklistItem(label='Bebidas extras', checked=False),
    ChecklistItem(label='Itens de uso pessoal', checked=False),
]


def seed_tours() -> list[Tour]:
    return [
        Tour(
            id=slug,
            slug=slug,
            title=title,
            category=category,
            description=description,
            media=[tour_image(slug, title)],
            attributes=[
                Attribute(key='Duração', value='A combinar'),
                Attribute(key='Local', value='Tumbira, Rio Negro'),
            ],
            includes=list(DEFAULT_INCLUDES),
            excludes=list(DEFAULT_EXCLUDES),
            featured=featured,
            sort_order=index + 1,
            status='published',
        )
        for index, (slug, title, category, description, featured) in enumerate(TOURS)
    ]


def seed_lodgings() -> list[Lodging]:
    """As duas formas de hospedagem do site (Figma, ago/2026): pousada com
    quartos de 1 a 4 pessoas e casa inteira para grupos. Comodidades ficam
    vazias até a equipe confirmar o que cada uma tem. O pernoite na mata é um
    passeio, não uma hospedagem."""
    return [
        Lodging(
            id='pousada-ribeirinha',
            slug='pousada-ribeirinha',
            title='Pousada ribeirinha',
            description='Quartos para 1 a 4 pessoas dentro da comunidade, perto da vida do rio.',
            media=[
                img('/media/paginas/hospedagens/hero-hospedagens.jpg', 'Pousada ribeirinha'),
                img('/media/galerias/home/vida-na-comunidade.jpg', 'Vida na comunidade'),
            ],
            attributes=[
                Attribute(key='Capacidade', value='1 a 4 pessoas por quarto'),
                Attribute(key='Quartos', value='Individual, duplo, triplo e quádruplo'),
            ],
            amenities=[],
            sort_order=1,
            status='published',
        ),
        Lodging(
            id='casa-na-comunidade',
            slug='casa-na-comunidade',
            title='Casa na comunidade',
            description='Uma casa inteira para o grupo, para quem quer viver o dia a dia de Tumbira com mais espaço.',
            media=[img('/media/galerias/home/vida-na-comunidade.jpg', 'Casa na comunidade')],
            attributes=[
                Attribute(key='Capacidade', value='Grupos a partir de 4 pessoas'),
                Attribute(key='Tipo', value='Casa inteira'),
            ],
            amenities=[],
            sort_order=2,
            status='published',
        ),
    ]


def seed_people() -> list[Person]:
    return [
        Person(
            id='vilson',
            slug='vilson',
            name='Vilson',
            role='Fundador',
            photo=img('/media/pessoas/vilson/vilson.jpg', 'Vilson', position='top'),
            bio='Uma das pessoas que ajudou a transformar o conhecimento de Tumbira em experiências acolhedoras para quem chega.',
            sort_order=1,
            status='published',
        ),
        Person(
            id='familia',
            slug='familia',
            name='Família Yuparã',
            role='Comunidade',
            photo=img('/media/site/yupara-logo.png', 'Yuparã'),
            bio='A família que recebe visitantes com atenção, conhecimento e hospitalidade de verdade.',
            sort_order=2,
            status='published',
        ),
    ]


GALLERY_ITEMS = [
    ('chegada-pelo-rio', 'Chegada pelo rio'),
    ('vida-na-comunidade', 'Vida na comunidade'),
    ('amanhecer-em-tumbira', 'Amanhecer em Tumbira'),
    ('caminhos-da-floresta', 'Caminhos da floresta'),
    ('aguas-do-rio-negro', 'Águas do Rio Negro'),
    ('tempo-para-ficar', 'Tempo para ficar'),
]


def seed_galleries() -> list[Gallery]:
    return [
        Gallery(
            id='home',
            slug='home',
            title='O lugar, sem filtro',
            description='Imagens de quem já viveu esse caminho.',
            items=[
                img(f'/media/galerias/home/{name}.jpg', caption)
                for name, caption in GALLERY_ITEMS
            ],
            sort_order=1,
            status='published',
        )
    ]


def seed_content_blocks() -> list[ContentBlock]:
    """Free-form copy, editable in the admin."""
    return [
        ContentBlock(key='site.brand', page='Site', label='Nome da organização', value='Yuparã'),
        ContentBlock(key='site.tagline', page='Site', label='Frase abaixo do nome (menu)', value='pousada ribeirinha'),
        ContentBlock(key='site.location', page='Site', label='Localização (rodapé)', value='Comunidade Tumbira · Amazonas'),
        ContentBlock(key='home.hero.eyebrow', page='Início', label='Selo acima do título principal', value='Rio Negro · Amazonas'),
        ContentBlock(key='home.hero.title', page='Início', label='Título principal', value='A floresta te espera.'),
        ContentBlock(key='home.hero.text', page='Início', label='Texto abaixo do título principal', value='Tumbira é um lugar para sair do caminho conhecido e encontrar outro jeito de estar no mundo.'),
        ContentBlock(key='home.intro.title', page='Início', label='Título da seção "a experiência"', value='Uma viagem que começa muito antes de chegar.'),
        ContentBlock(key='home.intro.text', page='Início', label='Texto da seção "a experiência"', value='Em Tumbira, o tempo se mede pelo rio. Você chega de barco, atravessa a mata, conhece as pessoas e deixa a pressa na margem.'),
        ContentBlock(key='home.benefit1.title', page='Início', label='Diferencial 1 · título', value='Direto com a comunidade'),
        ContentBlock(key='home.benefit1.text', page='Início', label='Diferencial 1 · texto', value='Sua viagem fortalece quem vive e cuida de Tumbira.'),
        ContentBlock(key='home.benefit2.title', page='Início', label='Diferencial 2 · título', value='Você escolhe o ritmo'),
        ContentBlock(key='home.benefit2.text', page='Início', label='Diferencial 2 · texto', value='Combine dias, passeios e formas de hospedagem com liberdade.'),
        ContentBlock(key='home.benefit3.title', page='Início', label='Diferencial 3 · título', value='Chegada sem complicação'),
        ContentBlock(key='home.benefit3.text', page='Início', label='Diferencial 3 · texto', value='A gente organiza o translado de Manaus até a comunidade.'),
        ContentBlock(key='home.tours.title', page='Início', label='Título da seção de passeios', value='Um roteiro que se monta com você.'),
        ContentBlock(key='home.tours.text', page='Início', label='Texto da seção de passeios', value='Mais de quinze possibilidades para combinar, sem pacotes engessados.'),
        ContentBlock(key='about.hero.title', page='Quem somos', label='Título principal', value='Uma família que conhece o caminho.'),
        ContentBlock(key='about.hero.text', page='Quem somos', label='Texto abaixo do título principal', value='Somos a família que criou a Yuparã para receber você em Tumbira.'),
        ContentBlock(key='about.story.title', page='Quem somos', label='Título da história', value='Yuparã é uma empresa familiar de Tumbira.'),
        ContentBlock(key='about.story.text', page='Quem somos', label='Texto da história', value='Tumbira é a comunidade inteira. A Yuparã é a empresa da nossa família, criada por moradores que conhecem as águas, os caminhos, os tempos do rio e as histórias que fazem este lugar ser o que é.'),
        ContentBlock(key='community.story.title', page='Comunidade', label='Título da história', value='Turismo que nasce de dentro.'),
        ContentBlock(key='community.story.text', page='Comunidade', label='Texto da história', value='A Yuparã é feita pelos donos do negócio, pelas famílias e pelos moradores de Tumbira. Cada experiência é conduzida por quem conhece o território e sabe contar suas histórias.'),
        ContentBlock(key='community.quote', page='Comunidade', label='Citação em destaque', value='Aqui a gente recebe as pessoas como recebe um amigo: mostrando a nossa casa com cuidado.'),
        ContentBlock(key='tours.hero.text', page='Passeios', label='Texto abaixo do título principal', value='A partir de 4 dias e 3 noites, você combina as experiências, os dias de rio e o jeito de se hospedar.'),
        ContentBlock(key='lodgings.intro.title', page='Hospedagens', label='Título da introdução', value='Mais que um lugar para dormir.'),
        ContentBlock(key='lodgings.intro.text', page='Hospedagens', label='Texto da introdução', value='A hospedagem faz parte da experiência. É onde a conversa continua depois do passeio, onde se prova a comida da casa e onde o dia começa com o som da comunidade.'),
        ContentBlock(key='contact.hero.text', page='Contato', label='Texto abaixo do título principal', value='Conte quando você quer vir. A gente responde com calma, tira suas dúvidas e monta uma experiência possível para você.'),
        ContentBlock(key='contact.form.title', page='Contato', label='Título do formulário', value='Monte seu pedido e mande pra gente.'),
        ContentBlock(key='contact.form.text', page='Contato', label='Texto do formulário', value='Preencha o que já souber — o resto a gente combina na conversa. Sua mensagem sai pronta pelo WhatsApp ou por e-mail.'),
        ContentBlock(key='contact.whatsapp', page='Contato', label='WhatsApp (com DDD, ex.: (92) 99999-0000)', value=''),
        ContentBlock(key='contact.email', page='Contato', label='E-mail', value='reservas@yupara.com.br'),
    ]


def seed_site_images() -> list[SiteImage]:
    """Single images tied to a page, editable in the admin."""
    return [
        SiteImage(key='site.logo', page='Site', label='Logo', media=img('/media/site/yupara-logo.png', 'Yuparã')),
        SiteImage(key='home.hero', page='Início', label='Imagem principal (hero)', media=img('/media/paginas/home/hero-rio-negro.jpg')),
        SiteImage(key='about.hero', page='Quem somos', label='Imagem da marca', media=img('/media/site/yupara-logo.png', 'Yuparã')),
        SiteImage(key='community.hero', page='Comunidade', label='Imagem principal (hero)', media=img('/media/paginas/comunidade/hero-comunidade.jpg', position='bottom')),
        SiteImage(key='community.photo', page='Comunidade', label='Foto da vida na comunidade', media=img('/media/paginas/comunidade/vida-na-comunidade.jpg')),
        SiteImage(key='tours.hero', page='Passeios', label='Imagem principal (hero)', media=img('/media/paginas/passeios/hero-passeios.jpg')),
        SiteImage(key='lodgings.hero', page='Hospedagens', label='Imagem principal (hero)', media=img('/media/paginas/hospedagens/hero-hospedagens.jpg')),
        SiteImage(key='contact.hero', page='Contato', label='Imagem principal (hero)', media=img('/media/paginas/contato/hero-contato.jpg')),
    ]
