"""Pedidos do formulário de contato: o site cria, o admin lê e acompanha."""
from __future__ import annotations


def _pedido(**changes):
    body = {
        'name': 'Ana',
        'email': 'Ana@Exemplo.com',
        'phone': '(11) 90000-0000',
        'channel': 'whatsapp',
        'date_mode': 'estimadas',
        'period': 'julho',
        'nights': 5,
        'people': 3,
        'lodging': 'pousada',
        'tour_ids': [],
        'diet': 'vegetariana',
        'message': 'Queremos ver os botos.',
        'consent': True,
    }
    body.update(changes)
    return body


def test_public_request_is_saved_and_listed_for_admin(admin):
    tours = admin.get('/api/content').json()['tours']
    tour = tours[0]
    response = admin.post('/api/pedidos', json=_pedido(tour_ids=[tour['id'], 'nao-existe', tour['id']]))
    assert response.status_code == 202, response.text

    listed = admin.get('/api/admin/pedidos').json()
    assert len(listed) == 1
    saved = listed[0]
    assert saved['email'] == 'ana@exemplo.com'
    assert saved['status'] == 'novo'
    assert saved['tours'] == [{'id': tour['id'], 'title': tour['title']}]
    assert saved['consent_at'] and saved['expires_at']


def test_consent_is_required(api):
    response = api.post('/api/pedidos', json=_pedido(consent=False))
    assert response.status_code == 400


def test_honeypot_pretends_success_and_saves_nothing(admin):
    response = admin.post('/api/pedidos', json=_pedido(website='http://spam'))
    assert response.status_code == 202
    assert admin.get('/api/admin/pedidos').json() == []


def test_rate_limit_per_ip(api):
    headers = {'X-Forwarded-For': '203.0.113.9, 130.176.0.1'}
    codes = [api.post('/api/pedidos', json=_pedido(), headers=headers).status_code for _ in range(6)]
    assert codes[:5] == [202] * 5
    assert codes[5] == 429
    # Outro visitante atrás do mesmo ponto do CloudFront não é bloqueado.
    other = api.post('/api/pedidos', json=_pedido(), headers={'X-Forwarded-For': '198.51.100.7, 130.176.0.1'})
    assert other.status_code == 202


def test_admin_updates_status_and_deletes(admin):
    admin.post('/api/pedidos', json=_pedido())
    pedido = admin.get('/api/admin/pedidos').json()[0]

    updated = admin.put(f"/api/admin/pedidos/{pedido['id']}", json={'status': 'respondido', 'note': 'Vilson respondeu'})
    assert updated.status_code == 200
    assert updated.json()['status'] == 'respondido'
    assert updated.json()['note'] == 'Vilson respondeu'

    assert admin.delete(f"/api/admin/pedidos/{pedido['id']}").status_code == 204
    assert admin.get('/api/admin/pedidos').json() == []


def test_admin_list_requires_login(api):
    assert api.get('/api/admin/pedidos').status_code == 401
