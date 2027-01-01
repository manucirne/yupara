"""Single place where every environment-driven setting is resolved.

Importing this module fails fast when a production deployment is missing a
secret, so a misconfigured stack never boots with a guessable default.
"""
from __future__ import annotations

import logging
import os
import secrets
from pathlib import Path

logger = logging.getLogger('yupara')

APP_ENV = os.environ.get('APP_ENV', 'dev').lower()
IS_DEV = APP_ENV == 'dev'

# Repo root: backend/app/config.py -> backend/app -> backend -> <repo>
REPO_ROOT = Path(__file__).resolve().parents[2]

# Load backend/.env when present, so the documented `cp .env.example .env`
# actually takes effect. Real environment variables always win over the file.
try:
    from dotenv import load_dotenv

    load_dotenv(REPO_ROOT / 'backend' / '.env', override=False)
except ImportError:  # optional dependency; the app runs fine without it
    pass


def _require_secret(name: str, dev_file: Path) -> str:
    """Read a secret from the environment, refusing to invent one in production.

    In development the generated secret is cached on disk instead of being
    regenerated per process: `uvicorn --reload` restarts on every file save,
    and a fresh secret each time would silently invalidate the session you are
    in the middle of using.
    """
    value = os.environ.get(name)
    if value:
        return value

    if not IS_DEV:
        raise RuntimeError(
            f'{name} é obrigatório quando APP_ENV={APP_ENV}. '
            'Defina a variável de ambiente antes de iniciar a aplicação.'
        )

    if dev_file.is_file():
        return dev_file.read_text().strip()

    generated = secrets.token_urlsafe(48)
    dev_file.parent.mkdir(parents=True, exist_ok=True)
    dev_file.write_text(generated)
    dev_file.chmod(0o600)
    logger.warning(
        '%s não definido; gerado um segredo de desenvolvimento em %s. '
        'Defina a variável de ambiente em produção.', name, dev_file,
    )
    return generated


def _csv(name: str, default: str) -> list[str]:
    return [part.strip() for part in os.environ.get(name, default).split(',') if part.strip()]


# --- Auth ---------------------------------------------------------------
# No default secret: a forged token is a full admin takeover.
JWT_SECRET = _require_secret('ADMIN_JWT_SECRET', REPO_ROOT / 'backend' / '.data' / 'dev-jwt-secret')
JWT_ALGORITHM = 'HS256'
# Idle window. It slides forward while the admin is working (see app/session.py),
# so this is how long an abandoned session survives, not how long an edit may take.
ACCESS_TOKEN_MINUTES = int(os.environ.get('ADMIN_TOKEN_MINUTES', '120'))
PASSWORD_MIN_LENGTH = 12

SESSION_COOKIE = 'yupara_session'
CSRF_COOKIE = 'yupara_csrf'
CSRF_HEADER = 'X-CSRF-Token'
COOKIE_SECURE = os.environ.get('COOKIE_SECURE', 'false' if IS_DEV else 'true').lower() == 'true'
COOKIE_SAMESITE = os.environ.get('COOKIE_SAMESITE', 'lax')

LOGIN_MAX_ATTEMPTS = int(os.environ.get('LOGIN_MAX_ATTEMPTS', '5'))
LOGIN_WINDOW_SECONDS = int(os.environ.get('LOGIN_WINDOW_SECONDS', '900'))
LOGIN_LOCKOUT_SECONDS = int(os.environ.get('LOGIN_LOCKOUT_SECONDS', '900'))

# --- CORS ---------------------------------------------------------------
# Explicit origins only: credentials travel on the session cookie.
ALLOWED_ORIGINS = _csv('ALLOWED_ORIGINS', 'http://localhost:5173,http://127.0.0.1:5173')

# --- Media --------------------------------------------------------------
# One media root in both environments. Locally it is frontend/public/media,
# served by Vite; in AWS it is the media/ prefix of the site bucket, served by
# CloudFront. Either way the stored URL is the same relative path.
MEDIA_URL_PREFIX = '/media'
MEDIA_DIR = Path(os.environ.get('MEDIA_DIR', str(REPO_ROOT / 'frontend' / 'public' / 'media')))

USE_LOCAL_STORAGE = os.environ.get('USE_LOCAL_STORAGE', 'true').lower() == 'true'
MEDIA_BUCKET_NAME = os.environ.get('MEDIA_BUCKET_NAME', '')
MEDIA_KEY_PREFIX = os.environ.get('MEDIA_KEY_PREFIX', 'media')

MAX_IMAGE_BYTES = int(os.environ.get('MAX_IMAGE_BYTES', str(15 * 1024 * 1024)))
# Generous, because this is the size *before* conversion: uploads are re-encoded
# to H.264 at a capped resolution, which typically shrinks a phone clip ~40x.
MAX_VIDEO_BYTES = int(os.environ.get('MAX_VIDEO_BYTES', str(300 * 1024 * 1024)))
MAX_VIDEO_SECONDS = int(os.environ.get('MAX_VIDEO_SECONDS', '600'))
VIDEO_MAX_WIDTH = int(os.environ.get('VIDEO_MAX_WIDTH', '1280'))
VIDEO_CRF = int(os.environ.get('VIDEO_CRF', '26'))

# Responsive widths generated for every uploaded image. 1200 fills the gap
# that made laptops and phones with dense screens download the 1600 file.
IMAGE_WIDTHS = [400, 800, 1200, 1600]
# Widths that existed before 1200 was added: records and files made back then
# only have these, so code that describes old files must not promise a 1200.
LEGACY_IMAGE_WIDTHS = [400, 800, 1600]
# JPEG/PNG fallback quality (only browsers without WebP load it).
IMAGE_QUALITY = 82
# WebP quality per width. Larger files go lower: at 1600px the difference
# from 82 is not visible, and the file is a third smaller.
WEBP_QUALITY = {400: 80, 800: 78, 1200: 74, 1600: 72}
WEBP_METHOD = 6  # slowest, smallest encoder setting; uploads are rare, views are not

# --- Navigation ---------------------------------------------------------
NAV_MAX_ITEMS_DEFAULT = int(os.environ.get('NAV_MAX_ITEMS', '6'))
