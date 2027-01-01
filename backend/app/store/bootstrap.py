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
    """Adds the missing keys and refreshes their labels, preserving edited copy.

    `label` and `page` belong to the code — the admin form only writes `value`
    (or `media`). Rewriting them here is what makes a renamed field reach an
    install that already has the key; otherwise the admin would keep showing
    the old label forever.
    """
    existing = {item['key']: item for item in repository.list_items(table, entity)}
    for item in items:
        current = existing.get(item.key)
        if current is None:
            repository.put_item(table, entity, item.key, item.model_dump())
        elif (current.get('label'), current.get('page')) != (item.label, item.page):
            repository.put_item(
                table, entity, item.key, {**current, 'label': item.label, 'page': item.page}
            )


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
