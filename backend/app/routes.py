from __future__ import annotations

import uuid

from fastapi import Depends, FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app import repository
from app.db import table
from app.deps import get_current_admin
from app.models import (
    AdminOverview,
    ContentBlock,
    ContentBlockInput,
    Lodging,
    LodgingInput,
    LoginRequest,
    Page,
    PageInput,
    Person,
    PersonInput,
    Product,
    ProductInput,
    SiteImage,
    SiteImageInput,
    SiteSettings,
    ThemeUpdate,
    TokenResponse,
)
from app.security import create_access_token, verify_password
from app.store import bootstrap_content
from app.uploads import UPLOADS_DIR, USE_LOCAL_STORAGE, save_upload

app = FastAPI(title='Yuparã admin API', version='0.2.0')

app.add_middleware(
    CORSMiddleware,
    allow_origins=['*'],
    allow_methods=['*'],
    allow_headers=['*'],
)

if USE_LOCAL_STORAGE:
    UPLOADS_DIR.mkdir(parents=True, exist_ok=True)
    app.mount('/uploads', StaticFiles(directory=str(UPLOADS_DIR)), name='uploads')


@app.on_event('startup')
def on_startup() -> None:
    bootstrap_content(table)


@app.get('/health')
def health() -> dict[str, str]:
    return {'status': 'ok'}


# --- Auth -------------------------------------------------------------


@app.post('/api/auth/login', response_model=TokenResponse)
def login(payload: LoginRequest) -> TokenResponse:
    user = repository.get_item(table, 'USER', payload.email)
    if not user or not verify_password(payload.password, user['password_hash']):
        raise HTTPException(status_code=401, detail='E-mail ou senha inválidos')
    return TokenResponse(access_token=create_access_token(payload.email))


# --- Read-only public content API --------------------------------------


def _get_settings() -> SiteSettings:
    item = repository.get_item(table, 'SETTINGS', 'main')
    return SiteSettings(**item) if item else SiteSettings()


def _list_pages() -> list[Page]:
    return [Page(**item) for item in repository.list_items(table, 'PAGE')]


def _list_products() -> list[Product]:
    return [Product(**item) for item in repository.list_items(table, 'PRODUCT')]


def _list_people() -> list[Person]:
    return [Person(**item) for item in repository.list_items(table, 'PERSON')]


def _list_lodgings() -> list[Lodging]:
    return [Lodging(**item) for item in repository.list_items(table, 'LODGING')]


def _list_content_blocks() -> list[ContentBlock]:
    return sorted(
        (ContentBlock(**item) for item in repository.list_items(table, 'CONTENT_BLOCK')),
        key=lambda block: block.key,
    )


def _list_site_images() -> list[SiteImage]:
    return sorted(
        (SiteImage(**item) for item in repository.list_items(table, 'SITE_IMAGE')),
        key=lambda image: image.key,
    )


@app.get('/api/site-settings', response_model=SiteSettings)
def get_site_settings() -> SiteSettings:
    return _get_settings()


@app.get('/api/pages', response_model=list[Page])
def list_pages() -> list[Page]:
    return _list_pages()


@app.get('/api/products', response_model=list[Product])
def list_products() -> list[Product]:
    return _list_products()


@app.get('/api/people', response_model=list[Person])
def list_people() -> list[Person]:
    return _list_people()


@app.get('/api/lodgings', response_model=list[Lodging])
def list_lodgings() -> list[Lodging]:
    return _list_lodgings()


@app.get('/api/content-blocks', response_model=list[ContentBlock])
def list_content_blocks() -> list[ContentBlock]:
    return _list_content_blocks()


@app.get('/api/site-images', response_model=list[SiteImage])
def list_site_images() -> list[SiteImage]:
    return _list_site_images()


@app.get('/api/overview', response_model=AdminOverview)
def overview() -> AdminOverview:
    return AdminOverview(
        site_settings=_get_settings(),
        pages=_list_pages(),
        products=_list_products(),
        people=_list_people(),
        lodgings=_list_lodgings(),
        content_blocks=_list_content_blocks(),
        site_images=_list_site_images(),
    )


# --- Admin write API (requires a bearer token) --------------------------


@app.put('/api/admin/site-settings/theme', response_model=SiteSettings)
def update_theme(payload: ThemeUpdate, _: str = Depends(get_current_admin)) -> SiteSettings:
    settings = _get_settings()
    settings.theme.current = payload.colors
    settings.theme.customized = payload.customized
    repository.put_item(table, 'SETTINGS', 'main', settings.model_dump())
    return settings


@app.put('/api/admin/content-blocks/{key}', response_model=ContentBlock)
def update_content_block(key: str, payload: ContentBlockInput, _: str = Depends(get_current_admin)) -> ContentBlock:
    existing = repository.get_item(table, 'CONTENT_BLOCK', key)
    if not existing:
        raise HTTPException(status_code=404, detail='Bloco de conteúdo não encontrado')
    block = ContentBlock(key=key, page=existing['page'], label=existing['label'], value=payload.value)
    repository.put_item(table, 'CONTENT_BLOCK', key, block.model_dump())
    return block


@app.put('/api/admin/site-images/{key}', response_model=SiteImage)
def update_site_image(key: str, payload: SiteImageInput, _: str = Depends(get_current_admin)) -> SiteImage:
    existing = repository.get_item(table, 'SITE_IMAGE', key)
    if not existing:
        raise HTTPException(status_code=404, detail='Imagem não encontrada')
    image = SiteImage(key=key, page=existing['page'], label=existing['label'], value=payload.value, position=payload.position)
    repository.put_item(table, 'SITE_IMAGE', key, image.model_dump())
    return image


@app.post('/api/admin/uploads')
async def upload_image(category: str = 'geral', file: UploadFile = File(...), _: str = Depends(get_current_admin)) -> dict[str, str]:
    try:
        url = await save_upload(file, category)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    return {'url': url}


@app.post('/api/admin/products', response_model=Product)
def create_product(payload: ProductInput, _: str = Depends(get_current_admin)) -> Product:
    product = Product(id=str(uuid.uuid4()), **payload.model_dump())
    repository.put_item(table, 'PRODUCT', product.id, product.model_dump())
    return product


@app.put('/api/admin/products/{product_id}', response_model=Product)
def update_product(product_id: str, payload: ProductInput, _: str = Depends(get_current_admin)) -> Product:
    if not repository.get_item(table, 'PRODUCT', product_id):
        raise HTTPException(status_code=404, detail='Produto não encontrado')
    product = Product(id=product_id, **payload.model_dump())
    repository.put_item(table, 'PRODUCT', product_id, product.model_dump())
    return product


@app.delete('/api/admin/products/{product_id}', status_code=204)
def delete_product(product_id: str, _: str = Depends(get_current_admin)) -> None:
    repository.delete_item(table, 'PRODUCT', product_id)


@app.post('/api/admin/people', response_model=Person)
def create_person(payload: PersonInput, _: str = Depends(get_current_admin)) -> Person:
    person = Person(id=str(uuid.uuid4()), **payload.model_dump())
    repository.put_item(table, 'PERSON', person.id, person.model_dump())
    return person


@app.put('/api/admin/people/{person_id}', response_model=Person)
def update_person(person_id: str, payload: PersonInput, _: str = Depends(get_current_admin)) -> Person:
    if not repository.get_item(table, 'PERSON', person_id):
        raise HTTPException(status_code=404, detail='Pessoa não encontrada')
    person = Person(id=person_id, **payload.model_dump())
    repository.put_item(table, 'PERSON', person_id, person.model_dump())
    return person


@app.delete('/api/admin/people/{person_id}', status_code=204)
def delete_person(person_id: str, _: str = Depends(get_current_admin)) -> None:
    repository.delete_item(table, 'PERSON', person_id)


@app.post('/api/admin/lodgings', response_model=Lodging)
def create_lodging(payload: LodgingInput, _: str = Depends(get_current_admin)) -> Lodging:
    lodging = Lodging(id=str(uuid.uuid4()), **payload.model_dump())
    repository.put_item(table, 'LODGING', lodging.id, lodging.model_dump())
    return lodging


@app.put('/api/admin/lodgings/{lodging_id}', response_model=Lodging)
def update_lodging(lodging_id: str, payload: LodgingInput, _: str = Depends(get_current_admin)) -> Lodging:
    if not repository.get_item(table, 'LODGING', lodging_id):
        raise HTTPException(status_code=404, detail='Hospedagem não encontrada')
    lodging = Lodging(id=lodging_id, **payload.model_dump())
    repository.put_item(table, 'LODGING', lodging_id, lodging.model_dump())
    return lodging


@app.delete('/api/admin/lodgings/{lodging_id}', status_code=204)
def delete_lodging(lodging_id: str, _: str = Depends(get_current_admin)) -> None:
    repository.delete_item(table, 'LODGING', lodging_id)


@app.post('/api/admin/pages', response_model=Page)
def create_page(payload: PageInput, _: str = Depends(get_current_admin)) -> Page:
    page = Page(id=str(uuid.uuid4()), **payload.model_dump())
    repository.put_item(table, 'PAGE', page.id, page.model_dump())
    return page


@app.put('/api/admin/pages/{page_id}', response_model=Page)
def update_page(page_id: str, payload: PageInput, _: str = Depends(get_current_admin)) -> Page:
    if not repository.get_item(table, 'PAGE', page_id):
        raise HTTPException(status_code=404, detail='Página não encontrada')
    page = Page(id=page_id, **payload.model_dump())
    repository.put_item(table, 'PAGE', page_id, page.model_dump())
    return page


@app.delete('/api/admin/pages/{page_id}', status_code=204)
def delete_page(page_id: str, _: str = Depends(get_current_admin)) -> None:
    repository.delete_item(table, 'PAGE', page_id)
