"""Pedidos de viagem enviados pelo formulário de contato do site."""
from __future__ import annotations

import re
from typing import Literal, Optional

from pydantic import BaseModel, Field, field_validator

RequestStatus = Literal['novo', 'respondido', 'fechado', 'cancelado']

EMAIL_RE = re.compile(r'^[^@\s]+@[^@\s]+\.[^@\s]+$')
DATE_RE = re.compile(r'^\d{4}-\d{2}-\d{2}$')


class TripRequestInput(BaseModel):
    """O que o site manda: os mesmos campos do formulário de contato.

    Os limites de tamanho seguram abuso. Obrigatórios: nome, e-mail e o
    consentimento para guardar os dados.
    """

    name: str = Field(min_length=1, max_length=120)
    email: str = Field(min_length=3, max_length=200)
    phone: str = Field(default='', max_length=40)
    # Por onde a pessoa mandou a mensagem pronta (o botão que ela apertou).
    channel: Literal['whatsapp', 'email'] = 'email'
    date_mode: Literal['estimadas', 'exatas'] = 'estimadas'
    arrival: str = ''
    departure: str = ''
    period: str = Field(default='', max_length=120)
    nights: int = Field(default=4, ge=1, le=60)
    people: int = Field(default=2, ge=1, le=60)
    lodging: Literal['pousada', 'casa', 'indiferente'] = 'indiferente'
    tour_ids: list[str] = Field(default_factory=list, max_length=30)
    diet: str = Field(default='', max_length=300)
    message: str = Field(default='', max_length=3000)
    consent: bool = False
    # Campo invisível para pessoas. Robôs que preenchem tudo caem aqui.
    website: str = Field(default='', max_length=200)

    @field_validator('name', 'email', 'phone', 'period', 'diet', 'message', 'website')
    @classmethod
    def _strip(cls, value: str) -> str:
        return value.strip()

    @field_validator('email')
    @classmethod
    def _email(cls, value: str) -> str:
        if not EMAIL_RE.match(value):
            raise ValueError('E-mail inválido.')
        return value.lower()

    @field_validator('arrival', 'departure')
    @classmethod
    def _date(cls, value: str) -> str:
        if value and not DATE_RE.match(value):
            raise ValueError('Data inválida.')
        return value


class TripRequest(BaseModel):
    id: str
    created_at: str
    status: RequestStatus = 'novo'
    # Anotação da equipe (quem respondeu, o que ficou combinado).
    note: str = ''
    name: str
    email: str
    phone: str = ''
    channel: str = 'email'
    date_mode: str = 'estimadas'
    arrival: str = ''
    departure: str = ''
    period: str = ''
    nights: int = 4
    people: int = 2
    lodging: str = 'indiferente'
    # Títulos guardados junto: se um passeio mudar de nome ou sair do site,
    # o pedido continua dizendo o que a pessoa escolheu.
    tours: list[dict[str, str]] = Field(default_factory=list)
    diet: str = ''
    message: str = ''
    consent_at: str = ''
    expires_at: Optional[int] = None


class TripRequestUpdate(BaseModel):
    status: Optional[RequestStatus] = None
    note: Optional[str] = Field(default=None, max_length=2000)
