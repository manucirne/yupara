"""First-run content and admin account."""
from __future__ import annotations

import logging
import os
import secrets

from app import repository
from app.security import SCHEME, hash_password, now_stamp
from app.store import migrations, seed

logger = logging.getLogger('yupara.bootstrap')


def bootstrap(table) -> None:
    """Upgrade existing data, then fill in whatever is still missing.

    Each collection is seeded independently, so adding a new default (a new
    content block, say) reaches installs that already have their own data.
    """
    migrations.run(table)

    if not repository.list_items(table, 'SETTINGS'):
        repository.put_item(table, 'SETTINGS', 'main', seed.seed_site_settings().model_dump())

    _seed_collection(table, 'TOUR', seed.seed_tours())
    _seed_collection(table, 'LODGING', seed.seed_lodgings())
    _seed_collection(table, 'PERSON', seed.seed_people())
    _seed_collection(table, 'GALLERY', seed.seed_galleries())

    _seed_by_key(table, 'CONTENT_BLOCK', seed.seed_content_blocks())
    _seed_by_key(table, 'SITE_IMAGE', seed.seed_site_images())

    bootstrap_admin_user(table)


def _seed_collection(table, entity: str, items: list) -> None:
    if repository.list_items(table, entity):
        return
    for item in items:
        repository.put_item(table, entity, item.id, item.model_dump())


def _seed_by_key(table, entity: str, items: list) -> None:
    """Adds only the keys that do not exist yet, preserving edited copy."""
    existing = {item['key'] for item in repository.list_items(table, entity)}
    for item in items:
        if item.key not in existing:
            repository.put_item(table, entity, item.key, item.model_dump())


def bootstrap_admin_user(table) -> None:
    if repository.list_items(table, 'USER'):
        return

    email = os.environ.get('ADMIN_EMAIL', 'admin@yupara.com')
    password = os.environ.get('ADMIN_PASSWORD')
    generated = password is None
    if generated:
        # Never ship a known default password. A random one is printed once,
        # here, and must be replaced on first sign-in.
        password = secrets.token_urlsafe(18)

    repository.put_item(
        table,
        'USER',
        email,
        {
            'email': email,
            'password_hash': hash_password(password),
            'password_scheme': SCHEME,
            'password_changed_at': now_stamp(),
            'must_change_password': generated,
        },
    )

    if generated:
        logger.warning(
            'Admin criado: %s / senha temporária: %s  '
            '(anote agora — ela não será mostrada de novo e deve ser trocada no primeiro acesso)',
            email,
            password,
        )
    else:
        logger.info('Admin criado: %s (senha vinda de ADMIN_PASSWORD).', email)
