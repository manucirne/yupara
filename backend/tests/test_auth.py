"""Login hardening."""
from __future__ import annotations

CREDENTIALS = {'email': 'admin@teste.com', 'password': 'senha-de-teste-123'}


def test_session_travels_in_an_httponly_cookie(api):
    response = api.post('/api/auth/login', json=CREDENTIALS)

    assert response.status_code == 200
    # The token must not be in the body: it used to be stored in localStorage,
    # readable by any injected script.
    assert 'access_token' not in response.text

    session = response.cookies.get('yupara_session')
    assert session
    assert 'HttpOnly' in response.headers['set-cookie']


def test_write_without_csrf_header_is_blocked(api):
    api.post('/api/auth/login', json=CREDENTIALS)
    response = api.put('/api/admin/settings', json={'brand': 'Sequestrado'})

    assert response.status_code == 403


def test_write_with_csrf_header_succeeds(admin):
    response = admin.put('/api/admin/settings', json={'brand': 'Novo Nome'})

    assert response.status_code == 200
    assert response.json()['brand'] == 'Novo Nome'


def test_admin_overview_requires_a_session(api):
    assert api.get('/api/admin/overview').status_code == 401


def test_login_locks_out_after_repeated_failures(api):
    for _ in range(5):
        api.post('/api/auth/login', json={**CREDENTIALS, 'password': 'errada'})

    blocked = api.post('/api/auth/login', json={**CREDENTIALS, 'password': 'errada'})
    assert blocked.status_code == 429
    assert 'Retry-After' in blocked.headers

    # Even the right password has to wait, or the lockout would be pointless.
    assert api.post('/api/auth/login', json=CREDENTIALS).status_code == 429


def test_unknown_and_wrong_password_are_indistinguishable(api):
    unknown = api.post('/api/auth/login', json={'email': 'ninguem@teste.com', 'password': 'x'})
    wrong = api.post('/api/auth/login', json={**CREDENTIALS, 'password': 'errada'})

    assert unknown.status_code == wrong.status_code == 401
    assert unknown.json() == wrong.json()


def test_changing_the_password_invalidates_older_sessions(api):
    first = api.post('/api/auth/login', json=CREDENTIALS)
    old_session = first.cookies['yupara_session']
    api.headers.update({'X-CSRF-Token': first.json()['csrf_token']})

    changed = api.put(
        '/api/auth/password',
        json={'current_password': CREDENTIALS['password'], 'new_password': 'outra-senha-bem-longa'},
    )
    assert changed.status_code == 204

    api.cookies.set('yupara_session', old_session)
    assert api.get('/api/auth/me').status_code == 401


def test_short_passwords_are_refused(admin):
    response = admin.put(
        '/api/auth/password',
        json={'current_password': CREDENTIALS['password'], 'new_password': 'curta'},
    )

    assert response.status_code == 400


def test_logout_clears_the_session(admin):
    assert admin.post('/api/auth/logout').status_code == 204
    admin.cookies.clear()
    assert admin.get('/api/auth/me').status_code == 401


def test_a_fresh_session_is_not_reissued_on_every_request(admin):
    """No cookie churn while the token still has most of its life left."""
    response = admin.get('/api/admin/overview')

    assert response.status_code == 200
    assert 'set-cookie' not in response.headers


def test_session_slides_forward_while_the_admin_works(api, monkeypatch):
    """A long edit must not expire the session out from under the save.

    The admin is built around editing for a while and saving once at the end,
    so a fixed window would lapse mid-edit and the save would arrive with no
    cookie at all — the request that produced 'Não autenticado'.
    """
    import app.security

    # Issue a token that is already near the end of its life.
    monkeypatch.setattr(app.security, 'ACCESS_TOKEN_MINUTES', 1)
    login = api.post('/api/auth/login', json=CREDENTIALS)
    api.headers.update({'X-CSRF-Token': login.json()['csrf_token']})
    issued = login.cookies['yupara_session']

    response = api.get('/api/admin/overview')

    assert response.status_code == 200
    assert 'set-cookie' in response.headers, 'a sessão deveria ter sido renovada'
    assert api.cookies['yupara_session'] != issued

    # The CSRF token the page already holds must survive the renewal.
    assert api.cookies['yupara_csrf'] == login.json()['csrf_token']


def test_the_renewed_session_still_works(api, monkeypatch):
    import app.security

    monkeypatch.setattr(app.security, 'ACCESS_TOKEN_MINUTES', 1)
    login = api.post('/api/auth/login', json=CREDENTIALS)
    api.headers.update({'X-CSRF-Token': login.json()['csrf_token']})

    api.get('/api/admin/overview')  # triggers the renewal
    monkeypatch.setattr(app.security, 'ACCESS_TOKEN_MINUTES', 120)

    assert api.put('/api/admin/settings', json={'brand': 'Depois da renovação'}).status_code == 200
