"""Admin write API.

The four content types behave identically, so their CRUD is registered once
by `_register_crud` instead of being written out four times.
"""
# NOTE: no `from __future__ import annotations` here — FastAPI resolves the
# request-body models from the real annotation objects supplied below.
from typing import Any, Callable, Optional, Type

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel

from app import repository
from app.db import table
from app.deps import admin_required
from app.models.content import (
    ContentBlock,
    ContentBlockInput,
    Gallery,
    GalleryInput,
    Lodging,
    LodgingInput,
    Person,
    PersonInput,
    SiteImage,
    SiteImageInput,
    Tour,
    TourInput,
)
from app.models.site import AdminOverview, SettingsUpdate, SiteSettings, ThemeUpdate
from app.services.content import build_site_content, get_settings
from app.services.slugs import slugify

router = APIRouter(prefix='/api/admin', tags=['admin'], dependencies=[Depends(admin_required)])


@router.get('/overview', response_model=AdminOverview)
def overview() -> AdminOverview:
    return build_site_content(table, include_drafts=True)


# --- Settings -----------------------------------------------------------


@router.put('/settings', response_model=SiteSettings)
def update_settings(payload: SettingsUpdate) -> SiteSettings:
    settings = get_settings(table)
    if payload.brand is not None:
        settings.brand = payload.brand
    if payload.nav_max_items is not None:
        settings.nav_max_items = max(1, min(20, payload.nav_max_items))
    repository.put_item(table, 'SETTINGS', 'main', settings.model_dump())
    return settings


@router.put('/settings/theme', response_model=SiteSettings)
def update_theme(payload: ThemeUpdate) -> SiteSettings:
    settings = get_settings(table)
    settings.theme.current = payload.colors
    settings.theme.customized = payload.customized
    repository.put_item(table, 'SETTINGS', 'main', settings.model_dump())
    return settings


# --- Keyed content ------------------------------------------------------


@router.put('/content-blocks/{key}', response_model=ContentBlock)
def update_content_block(key: str, payload: ContentBlockInput) -> ContentBlock:
    existing = repository.get_item(table, 'CONTENT_BLOCK', key)
    if not existing:
        raise HTTPException(status_code=404, detail='Bloco de conteúdo não encontrado')
    block = ContentBlock(key=key, page=existing['page'], label=existing['label'], value=payload.value)
    repository.put_item(table, 'CONTENT_BLOCK', key, block.model_dump())
    return block


@router.put('/site-images/{key}', response_model=SiteImage)
def update_site_image(key: str, payload: SiteImageInput) -> SiteImage:
    existing = repository.get_item(table, 'SITE_IMAGE', key)
    if not existing:
        raise HTTPException(status_code=404, detail='Imagem não encontrada')
    image = SiteImage(key=key, page=existing['page'], label=existing['label'], media=payload.media)
    repository.put_item(table, 'SITE_IMAGE', key, image.model_dump())
    return image


# --- Generic CRUD -------------------------------------------------------


def _dedupe(desired: str, taken: set[str]) -> str:
    value, counter = desired, 2
    while value in taken:
        value = f'{desired}-{counter}'
        counter += 1
    return value


def _unique_slug(entity: str, desired: str, item_id: Optional[str]) -> str:
    taken = {item.get('slug') for item in repository.list_items(table, entity) if item.get('id') != item_id}
    return _dedupe(desired, {slug for slug in taken if slug})


def _unique_id(entity: str, desired: str) -> str:
    """Ids must be unique among ids, not among slugs.

    They diverge as soon as an item is renamed (the id keeps the original
    slug), so checking the wrong set here would let a new item claim an
    existing item's key and overwrite it.
    """
    return _dedupe(desired, {item['id'] for item in repository.list_items(table, entity)})


def _register_crud(
    path: str,
    entity: str,
    model: Type[BaseModel],
    input_model: Type[BaseModel],
    title_of: Callable[[Any], str],
    noun: str,
) -> None:
    def build(payload: Any, item_id: Optional[str]) -> dict[str, Any]:
        desired = slugify(payload.slug or title_of(payload), fallback=noun)
        payload.slug = _unique_slug(entity, desired, item_id)
        # The id is the first slug and never moves, so an item's media folder
        # stays put even when its title (and therefore its slug) changes.
        return model(id=item_id or _unique_id(entity, payload.slug), **payload.model_dump()).model_dump()

    @router.post(path, response_model=model, name=f'create_{entity.lower()}')
    def create(payload: input_model) -> Any:  # type: ignore[valid-type]
        item = build(payload, None)
        repository.put_item(table, entity, item['id'], item)
        return item

    @router.put(path + '/{item_id}', response_model=model, name=f'update_{entity.lower()}')
    def update(item_id: str, payload: input_model) -> Any:  # type: ignore[valid-type]
        if not repository.get_item(table, entity, item_id):
            raise HTTPException(status_code=404, detail=f'{noun.capitalize()} não encontrado')
        item = build(payload, item_id)
        repository.put_item(table, entity, item_id, item)
        return item

    @router.delete(path + '/{item_id}', status_code=204, name=f'delete_{entity.lower()}')
    def delete(item_id: str) -> None:
        # Media files are left on disk on purpose: deleting content should not
        # silently destroy photos that another item may still reference.
        repository.delete_item(table, entity, item_id)


_register_crud('/tours', 'TOUR', Tour, TourInput, lambda p: p.title, 'passeio')
_register_crud('/lodgings', 'LODGING', Lodging, LodgingInput, lambda p: p.title, 'hospedagem')
_register_crud('/people', 'PERSON', Person, PersonInput, lambda p: p.name, 'pessoa')
_register_crud('/galleries', 'GALLERY', Gallery, GalleryInput, lambda p: p.title, 'galeria')


# --- Reordering ---------------------------------------------------------


# Path is `/order/{entity}` rather than `/{entity}/order` so it cannot be
# shadowed by the `/tours/{item_id}` route registered above.
@router.put('/order/{entity}', status_code=204, name='reorder')
def reorder(entity: str, ids: list[str]) -> None:
    """Persist the order produced by dragging items in the admin list."""
    entities = {'tours': 'TOUR', 'lodgings': 'LODGING', 'people': 'PERSON', 'galleries': 'GALLERY'}
    entity_type = entities.get(entity)
    if not entity_type:
        raise HTTPException(status_code=404, detail='Coleção desconhecida')

    for position, item_id in enumerate(ids, start=1):
        item = repository.get_item(table, entity_type, item_id)
        if item and item.get('sort_order') != position:
            item['sort_order'] = position
            repository.put_item(table, entity_type, item_id, item)
