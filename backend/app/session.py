"""Issuing, refreshing and clearing the admin session cookies.

Kept apart from the routes so the auth endpoints and the dependency that
guards every other endpoint can share one definition of what a session is.
"""
from __future__ import annotations

import time
from typing import Any, Optional

from fastapi import Request, Response

from app.config import (
    ACCESS_TOKEN_MINUTES,
    COOKIE_SAMESITE,
    COOKIE_SECURE,
    CSRF_COOKIE,
    SESSION_COOKIE,
)
from app.security import create_access_token, new_csrf_token

MAX_AGE = ACCESS_TOKEN_MINUTES * 60


def issue(response: Response, user: dict[str, Any], csrf: Optional[str] = None) -> str:
    """Set both cookies. Returns the CSRF token the client must echo back."""
    token = create_access_token(user['email'], user.get('password_changed_at', ''))
    csrf = csrf or new_csrf_token()

    # HttpOnly: page scripts cannot read the session, so an injected script
    # cannot walk off with it the way it could from localStorage.
    response.set_cookie(
        SESSION_COOKIE, token, max_age=MAX_AGE, httponly=True,
        secure=COOKIE_SECURE, samesite=COOKIE_SAMESITE, path='/',
    )
    # Readable on purpose: the client echoes it back in a header so the server
    # can tell a real admin request from a cross-site forgery.
    response.set_cookie(
        CSRF_COOKIE, csrf, max_age=MAX_AGE, httponly=False,
        secure=COOKIE_SECURE, samesite=COOKIE_SAMESITE, path='/',
    )
    return csrf


def clear(response: Response) -> None:
    for name in (SESSION_COOKIE, CSRF_COOKIE):
        response.delete_cookie(name, path='/', secure=COOKIE_SECURE, samesite=COOKIE_SAMESITE)


def refresh_if_stale(request: Request, response: Response, user: dict[str, Any], payload: dict[str, Any]) -> None:
    """Slide the expiry forward while someone is actually working.

    Without this the cookie simply vanishes mid-session: the admin is built
    around editing for a while and saving once at the end, so a fixed window
    would expire exactly while a long edit is in progress and the save would
    arrive with no cookie at all.
    """
    expires_at = payload.get('exp')
    if not isinstance(expires_at, (int, float)):
        return
    if expires_at - time.time() > MAX_AGE / 2:
        return

    # Keep the CSRF value the page already holds; only the window moves.
    issue(response, user, csrf=request.cookies.get(CSRF_COOKIE))
