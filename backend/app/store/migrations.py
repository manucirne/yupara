"""Upgrades content saved by earlier versions of this app.

Runs on every startup and is idempotent, so nobody has to remember to execute
a script. It handles the rename of PRODUCT to TOUR, the move from bare image
URLs to MediaItem, and — most importantly — rewrites the absolute
`http://localhost:8000/uploads/...` URLs that used to be stored in the
database and would 404 in production.
"""
from __future__ import annotations

import logging
from pathlib import Path
from typing import Any, Optional
from urllib.parse import urlparse

from app import repository
from app.config import LEGACY_IMAGE_WIDTHS, MEDIA_URL_PREFIX, REPO_ROOT
from app.services import images
from app.services.slugs import safe_segments, slugify

logger = logging.getLogger('yupara.migrations')

LEGACY_UPLOADS_DIR = REPO_ROOT / 'backend' / 'uploads'
LEGACY_PUBLIC_DIR = REPO_ROOT / 'frontend' / 'public'

# Site-image keys whose page folder reads better in Portuguese, plus the
# rename of the tours page from its old "passeios" key prefix.
SITE_IMAGE_FOLDER = {
    'site': ['site'],
    'home': ['paginas', 'home'],
    'about': ['paginas', 'quem-somos'],
    'community': ['paginas', 'comunidade'],
    'tours': ['paginas', 'passeios'],
    'passeios': ['paginas', 'passeios'],
    'lodgings': ['paginas', 'hospedagens'],
    'contact': ['paginas', 'contato'],
}

SITE_IMAGE_KEY_RENAMES = {'passeios.hero': 'tours.hero'}


def run(table) -> None:
    _migrate_products(table)
    _migrate_tours(table)
    _migrate_lodgings(table)
    _migrate_people(table)
    _migrate_site_images(table)
    _drop_pages(table)
    _stamp_users(table)


# --- entity-level migrations -------------------------------------------


def _migrate_products(table) -> None:
    """PRODUCT items become TOUR items; the old rows are removed."""
    for item in repository.list_items(table, 'PRODUCT'):
        item_id = item.get('id') or slugify(item.get('title', ''), 'passeio')
        item.pop('route', None)
        repository.put_item(table, 'TOUR', item_id, item)
        repository.delete_item(table, 'PRODUCT', item_id)
        logger.info('Migrado PRODUCT#%s para TOUR#%s', item_id, item_id)


def _migrate_tours(table) -> None:
    for item in repository.list_items(table, 'TOUR'):
        item_id = item['id']
        folder = safe_segments('passeios', slugify(item.get('slug') or item_id, item_id))
        if _convert_media_list(item, folder):
            repository.put_item(table, 'TOUR', item_id, item)


def _migrate_lodgings(table) -> None:
    for item in repository.list_items(table, 'LODGING'):
        item_id = item['id']
        item.pop('route', None)
        folder = safe_segments('hospedagens', slugify(item.get('slug') or item_id, item_id))
        if _convert_media_list(item, folder) or 'route' not in item:
            repository.put_item(table, 'LODGING', item_id, item)


def _migrate_people(table) -> None:
    for item in repository.list_items(table, 'PERSON'):
        item_id = item['id']
        changed = False

        if not item.get('slug'):
            item['slug'] = slugify(item.get('name', ''), item_id)
            changed = True

        folder = safe_segments('pessoas', slugify(item['slug'], item_id))
        photo = item.get('photo')
        if isinstance(photo, str) or 'photo_position' in item:
            position = item.pop('photo_position', 'center')
            media = _convert_url(photo, folder)
            if media:
                media['position'] = position
            item['photo'] = media
            changed = True

        if changed:
            repository.put_item(table, 'PERSON', item_id, item)


def _migrate_site_images(table) -> None:
    for item in repository.list_items(table, 'SITE_IMAGE'):
        key = item['key']
        if 'value' not in item and 'position' not in item:
            continue

        prefix = key.split('.')[0]
        folder = SITE_IMAGE_FOLDER.get(prefix, ['paginas', slugify(prefix, 'geral')])
        position = item.pop('position', 'center')
        media = _convert_url(item.pop('value', None), safe_segments(*folder))
        if media:
            media['position'] = position
        item['media'] = media

        new_key = SITE_IMAGE_KEY_RENAMES.get(key, key)
        item['key'] = new_key
        repository.put_item(table, 'SITE_IMAGE', new_key, item)
        if new_key != key:
            repository.delete_item(table, 'SITE_IMAGE', key)


def _drop_pages(table) -> None:
    """The Page model was seeded but never read by the site."""
    for item in repository.list_items(table, 'PAGE'):
        repository.delete_item(table, 'PAGE', item['id'])


def _stamp_users(table) -> None:
    for item in repository.list_items(table, 'USER'):
        if 'password_changed_at' in item:
            continue
        from app.security import now_stamp

        item['password_changed_at'] = now_stamp()
        # Records hashed before the SHA-256 pre-hash was introduced.
        item.setdefault('password_scheme', 'bcrypt-legacy')
        item.setdefault('must_change_password', True)
        repository.put_item(table, 'USER', item['email'], item)


# --- media conversion ---------------------------------------------------


def _convert_media_list(item: dict[str, Any], folder: list[str]) -> bool:
    """`images: [url]` -> `media: [MediaItem]`. Returns True when it changed."""
    if 'images' not in item and 'media' not in item:
        return False

    legacy = item.pop('images', None)
    if legacy is None:
        # Already on `media`; only rewrite entries still holding a bare URL.
        current = item.get('media') or []
        if not any(isinstance(entry, str) for entry in current):
            return False
        legacy = current

    converted = [media for media in (_convert_url(entry, folder) for entry in legacy) if media]
    item['media'] = converted
    return True


def _convert_url(value: Any, folder: list[str]) -> Optional[dict[str, Any]]:
    """Turn one legacy URL into a MediaItem dict, moving the file if needed."""
    if value in (None, ''):
        return None
    if isinstance(value, dict):
        return value  # already a MediaItem

    url = str(value)
    if url.startswith(f'{MEDIA_URL_PREFIX}/'):
        return {'kind': 'image', 'src': url, 'widths': list(LEGACY_IMAGE_WIDTHS), 'position': 'center'}

    source = _locate(url)
    if source is None or not source.is_file():
        logger.warning('Arquivo de mídia não encontrado para %s; referência mantida.', url)
        return {'kind': 'image', 'src': url, 'widths': [], 'position': 'center'}

    try:
        media = images.process_image(source.read_bytes(), source.name, folder)
    except ValueError as exc:
        logger.warning('Não foi possível converter %s: %s', url, exc)
        return {'kind': 'image', 'src': url, 'widths': [], 'position': 'center'}

    logger.info('Mídia movida: %s -> %s', url, media.src)
    return media.model_dump()


def _locate(url: str) -> Optional[Path]:
    """Map a stored URL back to the file it used to be served from."""
    path = urlparse(url).path if url.startswith(('http://', 'https://')) else url

    if path.startswith('/uploads/'):
        return LEGACY_UPLOADS_DIR / path.removeprefix('/uploads/')
    if path.startswith('/assets/'):
        return LEGACY_PUBLIC_DIR / path.lstrip('/')
    return None
