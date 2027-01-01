"""Password hashing and session tokens for the admin login."""
from __future__ import annotations

import base64
import hashlib
import secrets
import uuid
from datetime import datetime, timedelta, timezone
from typing import Any, Optional

import bcrypt
from jose import JWTError, jwt

from app.config import ACCESS_TOKEN_MINUTES, JWT_ALGORITHM, JWT_SECRET, PASSWORD_MIN_LENGTH

SCHEME = 'bcrypt-sha256'

# Compared against when the e-mail does not exist, so a missing account costs
# the same time as a wrong password and cannot be detected by timing.
DUMMY_HASH = bcrypt.hashpw(b'x' * 44, bcrypt.gensalt()).decode('utf-8')


def _prepare(password: str) -> bytes:
    """bcrypt silently truncates at 72 bytes; pre-hashing removes the limit."""
    digest = hashlib.sha256(password.encode('utf-8')).digest()
    return base64.b64encode(digest)


def hash_password(password: str) -> str:
    return bcrypt.hashpw(_prepare(password), bcrypt.gensalt()).decode('utf-8')


def verify_password(password: str, password_hash: str, scheme: str | None = SCHEME) -> bool:
    """Verify against the current scheme, or the pre-2026 raw-bcrypt records."""
    candidate = _prepare(password) if scheme == SCHEME else password.encode('utf-8')[:72]
    try:
        return bcrypt.checkpw(candidate, password_hash.encode('utf-8'))
    except ValueError:
        return False


def waste_time() -> None:
    """Run one bcrypt round so failed logins take a uniform amount of time."""
    bcrypt.checkpw(b'x' * 44, DUMMY_HASH.encode('utf-8'))


def validate_password(password: str) -> None:
    if len(password) < PASSWORD_MIN_LENGTH:
        raise ValueError(f'A senha precisa ter pelo menos {PASSWORD_MIN_LENGTH} caracteres.')
    if len(password) > 256:
        raise ValueError('A senha é longa demais.')


def create_access_token(subject: str, password_changed_at: str) -> str:
    now = datetime.now(timezone.utc)
    payload = {
        'sub': subject,
        'iat': now,
        'exp': now + timedelta(minutes=ACCESS_TOKEN_MINUTES),
        'jti': uuid.uuid4().hex,
        # Changing the password moves this value, invalidating older tokens.
        'pca': password_changed_at,
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)


def decode_access_token(token: str) -> Optional[dict[str, Any]]:
    try:
        return jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
    except JWTError:
        return None


def new_csrf_token() -> str:
    return secrets.token_urlsafe(32)


def now_stamp() -> str:
    return datetime.now(timezone.utc).isoformat()
