"""Login throttling, counted in the content table.

Lambda does not keep memory between invocations, so an in-process counter
would reset constantly and never block anything. Counters live as regular
items with a DynamoDB TTL attribute instead.
"""
from __future__ import annotations

import hashlib
import time

from app import repository
from app.config import LOGIN_LOCKOUT_SECONDS, LOGIN_MAX_ATTEMPTS, LOGIN_WINDOW_SECONDS

ENTITY = 'RATELIMIT'


def _key(scope: str, value: str) -> str:
    # Hashed so the table never holds a plain list of attempted e-mails.
    return hashlib.sha256(f'{scope}:{value.lower()}'.encode('utf-8')).hexdigest()[:32]


def _load(table, key: str) -> dict:
    return repository.get_item(table, ENTITY, key) or {}


def retry_after(table, scope: str, value: str) -> int:
    """Seconds the caller must wait, or 0 when the attempt is allowed."""
    record = _load(table, _key(scope, value))
    blocked_until = float(record.get('blocked_until', 0))
    remaining = blocked_until - time.time()
    return int(remaining) + 1 if remaining > 0 else 0


def register_failure(table, scope: str, value: str) -> None:
    key = _key(scope, value)
    record = _load(table, key)
    now = time.time()

    # Attempts older than the window do not count towards a lockout.
    first_at = float(record.get('first_at', now))
    count = int(record.get('count', 0))
    if now - first_at > LOGIN_WINDOW_SECONDS:
        first_at, count = now, 0

    count += 1
    blocked_until = now + LOGIN_LOCKOUT_SECONDS if count >= LOGIN_MAX_ATTEMPTS else 0.0
    repository.put_item(
        table,
        ENTITY,
        key,
        {
            'count': count,
            'first_at': first_at,
            'blocked_until': blocked_until,
            'expires_at': int(now + LOGIN_WINDOW_SECONDS + LOGIN_LOCKOUT_SECONDS),
        },
    )


def clear(table, scope: str, value: str) -> None:
    repository.delete_item(table, ENTITY, _key(scope, value))


def hit(table, scope: str, value: str, limit: int, window_seconds: int) -> bool:
    """Counts one use in a fixed window. False when the caller is over `limit`.

    Used by the public trip form: it doesn't need a lockout, only a ceiling
    per address so a script can't fill the table.
    """
    key = _key(scope, value)
    record = _load(table, key)
    now = time.time()
    first_at = float(record.get('first_at', now))
    count = int(record.get('count', 0))
    if now - first_at > window_seconds:
        first_at, count = now, 0
    if count >= limit:
        return False
    repository.put_item(
        table,
        ENTITY,
        key,
        {'count': count + 1, 'first_at': first_at, 'blocked_until': 0.0, 'expires_at': int(first_at + window_seconds)},
    )
    return True
