"""Pedidos de viagem: o site cria, a equipe lê e acompanha no admin."""
# NOTE: no `from __future__ import annotations` here — FastAPI resolves the
# request-body models from the real annotation objects.
import time
import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Request, status

from app import repository
from app.db import table
from app.deps import admin_required
from app.models.requests import TripRequest, TripRequestInput, TripRequestUpdate
from app.services import ratelimit

ENTITY = 'TRIP_REQUEST'
# Pedidos somem sozinhos depois desse prazo (TTL do DynamoDB): guardar dado
# pessoal além do necessário é o que a LGPD pede para evitar.
RETENTION_SECONDS = 540 * 24 * 3600  # ~18 meses
MAX_PER_HOUR_PER_IP = 5
# Teto geral: mesmo trocando de IP, um script não enche a tabela.
MAX_PER_HOUR_TOTAL = 60

public_router = APIRouter(tags=['pedidos'])


def _client_ip(request: Request) -> str:
    """IP de quem visita, não o do CloudFront.

    Atrás do CloudFront e do API Gateway, o endereço da conexão é o do ponto de
    presença, que muita gente divide. O CloudFront põe o IP do visitante no
    começo do X-Forwarded-For.
    """
    forwarded = request.headers.get('x-forwarded-for', '')
    first = forwarded.split(',')[0].strip()
    if first:
        return first
    return request.client.host if request.client else 'unknown'
admin_router = APIRouter(prefix='/api/admin', tags=['pedidos'], dependencies=[Depends(admin_required)])


@public_router.post('/api/pedidos', status_code=status.HTTP_202_ACCEPTED)
def create_request(payload: TripRequestInput, request: Request) -> dict[str, str]:
    # Robô: responde como se tivesse dado certo e não grava nada.
    if payload.website:
        return {'status': 'ok'}
    if not payload.consent:
        raise HTTPException(status_code=400, detail='É preciso autorizar o uso dos dados para responder o pedido.')

    too_many = HTTPException(status_code=429, detail='Muitos pedidos seguidos. Tente de novo mais tarde ou chame no WhatsApp.')
    if not ratelimit.hit(table, 'pedido', _client_ip(request), MAX_PER_HOUR_PER_IP, 3600):
        raise too_many
    if not ratelimit.hit(table, 'pedido-total', 'all', MAX_PER_HOUR_TOTAL, 3600):
        raise too_many

    published = {item['id']: item for item in repository.list_items(table, 'TOUR') if item.get('status') == 'published'}
    tours = [{'id': tour_id, 'title': published[tour_id]['title']} for tour_id in dict.fromkeys(payload.tour_ids) if tour_id in published]

    now = datetime.now(timezone.utc)
    data = payload.model_dump(exclude={'website', 'consent', 'tour_ids'})
    trip = TripRequest(
        id=f'{now.strftime("%Y%m%d%H%M%S")}-{uuid.uuid4().hex[:6]}',
        created_at=now.isoformat(),
        tours=tours,
        consent_at=now.isoformat(),
        expires_at=int(time.time()) + RETENTION_SECONDS,
        **data,
    )
    repository.put_item(table, ENTITY, trip.id, trip.model_dump())
    return {'status': 'ok', 'id': trip.id}


@admin_router.get('/pedidos', response_model=list[TripRequest])
def list_requests() -> list[TripRequest]:
    items = [TripRequest(**item) for item in repository.list_items(table, ENTITY)]
    return sorted(items, key=lambda item: item.created_at, reverse=True)


@admin_router.put('/pedidos/{request_id}', response_model=TripRequest)
def update_request(request_id: str, payload: TripRequestUpdate) -> TripRequest:
    current = repository.get_item(table, ENTITY, request_id)
    if not current:
        raise HTTPException(status_code=404, detail='Pedido não encontrado')
    changes = payload.model_dump(exclude_none=True)
    trip = TripRequest(**{**current, **changes})
    repository.put_item(table, ENTITY, trip.id, trip.model_dump())
    return trip


@admin_router.delete('/pedidos/{request_id}', status_code=204)
def delete_request(request_id: str) -> None:
    """Para quando a pessoa pede para apagar os dados dela."""
    if not repository.get_item(table, ENTITY, request_id):
        raise HTTPException(status_code=404, detail='Pedido não encontrado')
    repository.delete_item(table, ENTITY, request_id)
