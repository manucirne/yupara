from __future__ import annotations

from app.models import (
    Attribute,
    ChecklistItem,
    ContentBlock,
    Lodging,
    Page,
    PageContentSection,
    Person,
    Product,
    SiteImage,
    SiteSettings,
    SiteTheme,
    ThemeColors,
)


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
        theme=SiteTheme(
            default=default_theme(),
            current=default_theme(),
            customized=False,
        ),
    )


def seed_products() -> list[Product]:
    return [
        Product(
            id='rio-negro',
            slug='rio-negro',
            route='/produto/rio-negro',
            title='Rio Negro',
            category='rio e floresta',
            description='Experiência guiada pela paisagem do rio e pelos saberes da comunidade.',
            images=[
                '/assets/conteudo/passeios/focagem-noturna.jpg',
                '/assets/conteudo/passeios/canoagem.jpg',
                '/assets/conteudo/passeios/pesca-de-piranha.jpg',
            ],
            attributes=[
                Attribute(key='Duração', value='1 dia'),
                Attribute(key='Local', value='Tumbira'),
                Attribute(key='Grupo', value='Até 8 pessoas'),
            ],
            includes=[
                ChecklistItem(label='Guia local', checked=True),
                ChecklistItem(label='Almoço', checked=True),
                ChecklistItem(label='Transporte local', checked=True),
            ],
            excludes=[
                ChecklistItem(label='Bebidas extras', checked=False),
                ChecklistItem(label='Produtos de souvenir', checked=False),
            ],
            featured=True,
            sort_order=1,
        ),
        Product(
            id='canoagem',
            slug='canoagem',
            route='/produto/canoagem',
            title='Canoagem',
            category='água',
            description='Remar em águas calmas com uma vista detalhada da floresta e da vida local.',
            images=[
                '/assets/conteudo/passeios/canoagem.jpg',
                '/assets/conteudo/passeios/praia.jpg',
            ],
            attributes=[
                Attribute(key='Duração', value='2 horas'),
                Attribute(key='Nível', value='Iniciante'),
                Attribute(key='Local', value='Rio Negro'),
            ],
            includes=[
                ChecklistItem(label='Equipamento', checked=True),
                ChecklistItem(label='Guia', checked=True),
            ],
            excludes=[
                ChecklistItem(label='Refeição', checked=False),
            ],
            featured=False,
            sort_order=2,
        ),
    ]


def seed_people() -> list[Person]:
    return [
        Person(
            id='vilson',
            name='Vilson',
            role='Fundador',
            photo='/assets/conteudo/comunidade/vilson.jpg',
            bio='Uma das pessoas que ajudou a transformar o conhecimento de Tumbira em experiências acolhedoras para quem chega.',
            sort_order=1,
        ),
        Person(
            id='familia',
            name='Família Yuparã',
            role='Comunidade',
            photo='/assets/yuparalogo1.png',
            bio='A família que recebe visitantes com atenção, conhecimento e hospitality de verdade.',
            sort_order=2,
        ),
    ]


def seed_lodgings() -> list[Lodging]:
    return [
        Lodging(
            id='cabana-ribeirinha',
            slug='cabana-ribeirinha',
            route='/hospedagem/cabana-ribeirinha',
            title='Cabana Ribeirinha',
            description='Acomodação simples e acolhedora, com proximidade da vida da comunidade.',
            images=[
                '/assets/conteudo/hospedagens/hero-hospedagens.jpg',
                '/assets/conteudo/galeria/vida-na-comunidade.jpg',
            ],
            attributes=[
                Attribute(key='Capacidade', value='2 pessoas'),
                Attribute(key='Tipo', value='Cabana'),
                Attribute(key='Ambiente', value='Ribeirinho'),
            ],
            amenities=[
                ChecklistItem(label='Rede', checked=True),
                ChecklistItem(label='Banheiro compartilhado', checked=True),
                ChecklistItem(label='Vista para o rio', checked=True),
            ],
            sort_order=1,
        ),
        Lodging(
            id='pernoite-mata',
            slug='pernoite-mata',
            route='/hospedagem/pernoite-mata',
            title='Pernoite na Mata',
            description='Uma experiência mais íntima com a floresta e o ritmo da noite no rio.',
            images=['/assets/conteudo/passeios/pernoite-na-mata.jpg'],
            attributes=[
                Attribute(key='Capacidade', value='4 pessoas'),
                Attribute(key='Tipo', value='Experiência de floresta'),
            ],
            amenities=[
                ChecklistItem(label='Rede', checked=True),
                ChecklistItem(label='Apoio da comunidade', checked=True),
            ],
            sort_order=2,
        ),
    ]


def seed_pages() -> list[Page]:
    return [
        Page(
            id='home',
            slug='/',
            route='/',
            title='Início',
            template='home',
            sections=[
                PageContentSection(
                    id='hero',
                    type='hero',
                    title='A floresta te espera.',
                    subtitle='Rio Negro · Amazonas',
                    items=['/assets/conteudo/passeios/focagem-noturna.jpg'],
                ),
                PageContentSection(
                    id='benefits',
                    type='feature-grid',
                    title='Por que viajar com a Yuparã',
                    items=['Direto com a comunidade', 'Você escolhe o ritmo', 'Chegada sem complicação'],
                ),
                PageContentSection(
                    id='product-list',
                    type='product-list',
                    title='Possibilidades de Tumbira',
                ),
            ],
        ),
        Page(
            id='sobre',
            slug='/quem-somos',
            route='/quem-somos',
            title='Quem somos',
            template='about',
            sections=[
                PageContentSection(
                    id='people-list',
                    type='people-list',
                    title='Quem recebe você',
                )
            ],
        ),
        Page(
            id='produtos',
            slug='/produtos',
            route='/produtos',
            title='Passeios',
            template='products',
            sections=[
                PageContentSection(
                    id='product-list',
                    type='product-list',
                    title='Escolha suas experiências',
                )
            ],
        ),
        Page(
            id='hospedagens',
            slug='/hospedagens',
            route='/hospedagens',
            title='Hospedagens',
            template='lodging',
            sections=[
                PageContentSection(
                    id='lodging-list',
                    type='lodging-list',
                    title='Formas de ficar',
                )
            ],
        ),
    ]


def seed_all() -> dict[str, object]:
    return {
        'settings': seed_site_settings(),
        'pages': seed_pages(),
        'products': seed_products(),
        'people': seed_people(),
        'lodgings': seed_lodgings(),
    }


def seed_content_blocks() -> list[ContentBlock]:
    """Free-form text editable in the admin, matching the copy hardcoded in the site today."""
    return [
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
        ContentBlock(key='about.hero.title', page='Quem somos', label='Título principal', value='Uma família que conhece o caminho.'),
        ContentBlock(key='about.hero.text', page='Quem somos', label='Texto abaixo do título principal', value='Somos a família que criou a Yuparã para receber você em Tumbira.'),
        ContentBlock(key='about.story.title', page='Quem somos', label='Título da história', value='Yuparã é uma empresa familiar de Tumbira.'),
        ContentBlock(key='about.story.text', page='Quem somos', label='Texto da história', value='Tumbira é a comunidade inteira. A Yuparã é a empresa da nossa família, criada por moradores que conhecem as águas, os caminhos, os tempos do rio e as histórias que fazem este lugar ser o que é.'),
        ContentBlock(key='contact.hero.text', page='Contato', label='Texto abaixo do título principal', value='Conte quando você quer vir. A gente responde com calma, tira suas dúvidas e monta uma experiência possível para você.'),
        ContentBlock(key='contact.whatsapp', page='Contato', label='WhatsApp', value=''),
        ContentBlock(key='contact.email', page='Contato', label='E-mail', value='reservas@yupara.com.br'),
        ContentBlock(key='lodgings.intro.title', page='Hospedagens', label='Título da introdução', value='Mais que um lugar para dormir.'),
        ContentBlock(key='lodgings.intro.text', page='Hospedagens', label='Texto da introdução', value='A hospedagem faz parte da experiência. É onde a conversa continua depois do passeio, onde se prova a comida da casa e onde o dia começa com o som da comunidade.'),
        ContentBlock(key='site.brand', page='Site', label='Nome da organização', value='Yuparã'),
        ContentBlock(key='site.tagline', page='Site', label='Frase abaixo do nome (menu)', value='pousada ribeirinha'),
    ]


def seed_site_images() -> list[SiteImage]:
    """Free-form images editable in the admin, matching the assets hardcoded in the site today."""
    return [
        SiteImage(key='site.logo', page='Site', label='Logo', value='/assets/yuparalogo1.png'),
        SiteImage(key='home.hero', page='Início', label='Imagem principal (hero)', value='/assets/conteudo/home/hero-rio-negro.jpg'),
        SiteImage(key='about.hero', page='Quem somos', label='Imagem da marca', value='/assets/yuparalogo1.png'),
        SiteImage(key='community.hero', page='Comunidade', label='Imagem principal (hero)', value='/assets/conteudo/comunidade/hero-comunidade.jpg'),
        SiteImage(key='passeios.hero', page='Passeios', label='Imagem principal (hero)', value='/assets/conteudo/passeios/hero-passeios.jpg'),
        SiteImage(key='lodgings.hero', page='Hospedagens', label='Imagem principal (hero)', value='/assets/conteudo/hospedagens/hero-hospedagens.jpg'),
        SiteImage(key='contact.hero', page='Contato', label='Imagem principal (hero)', value='/assets/conteudo/contato/hero-contato.jpg'),
    ]


def bootstrap_content(table) -> None:
    """Populate DynamoDB with starter content the first time each collection is empty.

    Each entity type is seeded independently so adding new defaults later (e.g. a
    new content block) still shows up for people who already have local data.
    """
    import os

    from app import repository

    seed = seed_all()
    if not repository.list_items(table, 'SETTINGS'):
        repository.put_item(table, 'SETTINGS', 'main', seed['settings'].model_dump())
    if not repository.list_items(table, 'PAGE'):
        for page in seed['pages']:
            repository.put_item(table, 'PAGE', page.id, page.model_dump())
    if not repository.list_items(table, 'PRODUCT'):
        for product in seed['products']:
            repository.put_item(table, 'PRODUCT', product.id, product.model_dump())
    if not repository.list_items(table, 'PERSON'):
        for person in seed['people']:
            repository.put_item(table, 'PERSON', person.id, person.model_dump())
    if not repository.list_items(table, 'LODGING'):
        for lodging in seed['lodgings']:
            repository.put_item(table, 'LODGING', lodging.id, lodging.model_dump())

    existing_blocks = {item['key'] for item in repository.list_items(table, 'CONTENT_BLOCK')}
    for block in seed_content_blocks():
        if block.key not in existing_blocks:
            repository.put_item(table, 'CONTENT_BLOCK', block.key, block.model_dump())

    existing_images = {item['key'] for item in repository.list_items(table, 'SITE_IMAGE')}
    for image in seed_site_images():
        if image.key not in existing_images:
            repository.put_item(table, 'SITE_IMAGE', image.key, image.model_dump())

    bootstrap_admin_user(table, os.environ.get('ADMIN_EMAIL', 'admin@yupara.com'), os.environ.get('ADMIN_PASSWORD', 'ChangeMe123!'))


def bootstrap_admin_user(table, email: str, password: str) -> None:
    from app import repository
    from app.security import hash_password

    if repository.list_items(table, 'USER'):
        return
    repository.put_item(table, 'USER', email, {'email': email, 'password_hash': hash_password(password)})
