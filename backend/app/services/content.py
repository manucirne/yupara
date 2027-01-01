"""Loads content out of the table and assembles the site payload."""
from __future__ import annotations

from typing import TypeVar

from pydantic import BaseModel

from app import repository
from app.models.content import ContentBlock, Gallery, Lodging, Person, SiteImage, Tour
from app.models.site import AdminOverview, SiteContent, SiteSettings

T = TypeVar('T', bound=BaseModel)

# Entity type -> model, used by the generic admin CRUD as well.
ENTITIES: dict[str, type[BaseModel]] = {
    'TOUR': Tour,
    'LODGING': Lodging,
    'PERSON': Person,
    'GALLERY': Gallery,
}


def get_settings(table) -> SiteSettings:
    item = repository.get_item(table, 'SETTINGS', 'main')
    return SiteSettings(**item) if item else SiteSettings()


def list_of(table, entity: str, model: type[T]) -> list[T]:
    items = [model(**item) for item in repository.list_items(table, entity)]
    return sorted(items, key=lambda item: (item.sort_order, item.id))  # type: ignore[attr-defined]


def list_content_blocks(table) -> list[ContentBlock]:
    blocks = [ContentBlock(**item) for item in repository.list_items(table, 'CONTENT_BLOCK')]
    return sorted(blocks, key=lambda block: block.key)


def list_site_images(table) -> list[SiteImage]:
    site_images = [SiteImage(**item) for item in repository.list_items(table, 'SITE_IMAGE')]
    return sorted(site_images, key=lambda image: image.key)


def build_site_content(table, include_drafts: bool = False) -> SiteContent:
    """The whole site in one payload.

    Public callers get published content only — the previous single endpoint
    was unauthenticated and handed out every draft.
    """
    settings = get_settings(table)
    tours = list_of(table, 'TOUR', Tour)
    lodgings = list_of(table, 'LODGING', Lodging)
    people = list_of(table, 'PERSON', Person)
    galleries = list_of(table, 'GALLERY', Gallery)

    if not include_drafts:
        tours = [item for item in tours if item.status == 'published']
        lodgings = [item for item in lodgings if item.status == 'published']
        people = [item for item in people if item.status == 'published']
        galleries = [item for item in galleries if item.status == 'published']

    payload = {
        'site_settings': settings,
        'tours': tours,
        'lodgings': lodgings,
        'people': people,
        'galleries': galleries,
        'content_blocks': list_content_blocks(table),
        'site_images': list_site_images(table),
    }
    return AdminOverview(**payload) if include_drafts else SiteContent(**payload)
