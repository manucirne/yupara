from __future__ import annotations

from typing import Any

from fastapi import APIRouter, Depends, HTTPException, Request, Response, status

from app import repository
from app import session as session_cookies
from app.db import table
from app.deps import admin_required, current_admin
from app.models.auth import CurrentUser, LoginRequest, LoginResponse, PasswordChange
from app.security import (
    SCHEME,
    hash_password,
    now_stamp,
    validate_password,
    verify_password,
    waste_time,
)
from app.services import ratelimit

router = APIRouter(prefix='/api/auth', tags=['auth'])


@router.post('/login', response_model=LoginResponse)
def login(payload: LoginRequest, request: Request, response: Response) -> LoginResponse:
    client_ip = request.client.host if request.client else 'unknown'
    for scope, value in (('ip', client_ip), ('email', payload.email)):
        wait = ratelimit.retry_after(table, scope, value)
        if wait:
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail=f'Muitas tentativas. Tente novamente em {max(1, round(wait / 60))} minuto(s).',
                headers={'Retry-After': str(wait)},
            )

    user = repository.get_item(table, 'USER', payload.email)
    if not user:
        # Spend the same time as a real check so a missing account cannot be
        # told apart from a wrong password by response time.
        waste_time()
        _register_failure(client_ip, payload.email)
        raise HTTPException(status_code=401, detail='E-mail ou senha inválidos')

    if not verify_password(payload.password, user['password_hash'], user.get('password_scheme', SCHEME)):
        _register_failure(client_ip, payload.email)
        raise HTTPException(status_code=401, detail='E-mail ou senha inválidos')

    if user.get('password_scheme') != SCHEME:
        # Transparently upgrade pre-SHA-256 records on a successful sign-in.
        user['password_hash'] = hash_password(payload.password)
        user['password_scheme'] = SCHEME
        repository.put_item(table, 'USER', user['email'], user)

    ratelimit.clear(table, 'ip', client_ip)
    ratelimit.clear(table, 'email', payload.email)

    csrf = session_cookies.issue(response, user)
    return LoginResponse(
        email=user['email'],
        csrf_token=csrf,
        must_change_password=bool(user.get('must_change_password')),
    )


def _register_failure(client_ip: str, email: str) -> None:
    ratelimit.register_failure(table, 'ip', client_ip)
    ratelimit.register_failure(table, 'email', email)


@router.post('/logout', status_code=204)
def logout(response: Response) -> None:
    session_cookies.clear(response)


@router.get('/me', response_model=CurrentUser)
def me(user: dict[str, Any] = Depends(current_admin)) -> CurrentUser:
    return CurrentUser(email=user['email'], must_change_password=bool(user.get('must_change_password')))


@router.put('/password', status_code=204)
def change_password(
    payload: PasswordChange,
    response: Response,
    user: dict[str, Any] = Depends(admin_required),
) -> None:
    if not verify_password(payload.current_password, user['password_hash'], user.get('password_scheme', SCHEME)):
        raise HTTPException(status_code=400, detail='Senha atual incorreta.')
    try:
        validate_password(payload.new_password)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    user['password_hash'] = hash_password(payload.new_password)
    user['password_scheme'] = SCHEME
    user['password_changed_at'] = now_stamp()
    user['must_change_password'] = False
    repository.put_item(table, 'USER', user['email'], user)

    # Every token issued before this moment stops working, including this one.
    session_cookies.issue(response, user)
