"""Upload endpoints.

`folder` names the content the media belongs to (`passeios/canoagem`), which
is exactly where the files land — no more shared bucket of random filenames.
"""
from __future__ import annotations

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from pydantic import BaseModel

from app.config import MAX_IMAGE_BYTES, MAX_VIDEO_BYTES
from app.deps import admin_required
from app.models.media import MediaItem
from app.services import images, video
from app.services.slugs import safe_segments

router = APIRouter(prefix='/api/admin/media', tags=['media'], dependencies=[Depends(admin_required)])

MAX_UPLOAD_BYTES = max(MAX_IMAGE_BYTES, MAX_VIDEO_BYTES)

VIDEO_CONTENT_TYPES = ('video/',)
VIDEO_EXTENSIONS = ('.mp4', '.webm', '.mov')


class EmbedRequest(BaseModel):
    url: str
    alt: str = ''


def _segments(folder: str) -> list[str]:
    try:
        return safe_segments(*folder.split('/'))
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


async def _read_capped(upload: UploadFile) -> bytes:
    """Read the body without letting an oversized file exhaust memory."""
    chunks: list[bytes] = []
    total = 0
    while chunk := await upload.read(1024 * 1024):
        total += len(chunk)
        if total > MAX_UPLOAD_BYTES:
            raise HTTPException(
                status_code=413,
                detail=f'Arquivo acima do limite de {MAX_UPLOAD_BYTES // (1024 * 1024)} MB.',
            )
        chunks.append(chunk)
    return b''.join(chunks)


@router.post('/upload', response_model=MediaItem)
async def upload(
    folder: str = Form(...),
    alt: str = Form(''),
    file: UploadFile = File(...),
) -> MediaItem:
    segments = _segments(folder)
    content = await _read_capped(file)
    name = file.filename or 'arquivo'

    is_video = (file.content_type or '').startswith(VIDEO_CONTENT_TYPES) or name.lower().endswith(VIDEO_EXTENSIONS)
    try:
        if is_video:
            return video.process_video(content, name, segments, alt)
        return images.process_image(content, name, segments, alt)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@router.post('/embed', response_model=MediaItem)
def embed(payload: EmbedRequest) -> MediaItem:
    try:
        item = video.parse_embed(payload.url)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    item.alt = payload.alt
    return item
