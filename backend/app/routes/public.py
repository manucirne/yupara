from __future__ import annotations

from fastapi import APIRouter

from app.db import table
from app.models.site import SiteContent
from app.services.content import build_site_content

router = APIRouter(tags=['public'])


@router.get('/health')
def health() -> dict[str, str]:
    return {'status': 'ok'}


@router.get('/api/content', response_model=SiteContent)
def site_content() -> SiteContent:
    """Everything the site renders, published only, in one request."""
    return build_site_content(table, include_drafts=False)
