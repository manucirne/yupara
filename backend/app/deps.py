from __future__ import annotations

import secrets
from typing import Any

from fastapi import Depends, HTTPException, Request, Response, status

from app import repository
from app import session as session_cookies
from app.config import CSRF_COOKIE, CSRF_HEADER, SESSION_COOKIE
from app.db import table
from app.security import decode_access_token

SAFE_METHODS = {'GET', 'HEAD', 'OPTIONS'}


def _unauthorized(detail: str) -> HTTPException:
    return HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail=detail)


def current_admin(request: Request, response: Response) -> dict[str, Any]:
    """Resolve the signed-in admin from the HttpOnly session cookie.

    The token used to live in localStorage, where any injected script could
    read it; it is now a cookie the page's JavaScript cannot touch.
    """
    token = request.cookies.get(SESSION_COOKIE)
    if not token:
        raise _unauthorized('Não autenticado')

    payload = decode_access_token(token)
    if not payload:
        raise _unauthorized('Sessão expirada, entre novamente.')

    user = repository.get_item(table, 'USER', payload.get('sub', ''))
    if not user:
        raise _unauthorized('Usuário não encontrado')

    # A password change moves `password_changed_at`, retiring older tokens.
    if payload.get('pca') != user.get('password_changed_at'):
        raise _unauthorized('Sessão encerrada porque a senha foi alterada.')

    session_cookies.refresh_if_stale(request, response, user, payload)
    return user


def csrf_guard(request: Request) -> None:
    """Double-submit check on state-changing requests.

    SameSite=Lax already blocks the common cross-site POST; this also covers
    a deployment that has to serve the API from another origin.
    """
    if request.method in SAFE_METHODS:
        return
    cookie = request.cookies.get(CSRF_COOKIE, '')
    header = request.headers.get(CSRF_HEADER, '')
    if not cookie or not header or not secrets.compare_digest(cookie, header):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail='Requisição bloqueada (CSRF).')


def admin_required(
    user: dict[str, Any] = Depends(current_admin),
    _: None = Depends(csrf_guard),
) -> dict[str, Any]:
    return user
