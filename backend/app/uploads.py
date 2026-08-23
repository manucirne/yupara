"""Handles admin image uploads.

Local development saves files under backend/uploads/<category>/ and serves
them from the API at /uploads/... (mounted in routes.py). In AWS, uploads go
straight to an S3 media bucket instead (see cloudformation/06-media.yaml,
not yet deployed) so the same code works once USE_LOCAL_STORAGE=false.
"""
from __future__ import annotations

import io
import os
import re
import uuid
from pathlib import Path

from fastapi import UploadFile
from PIL import Image, ImageOps

USE_LOCAL_STORAGE = os.environ.get('USE_LOCAL_STORAGE', 'true').lower() == 'true'
UPLOADS_DIR = Path(os.environ.get('UPLOADS_DIR', str(Path(__file__).parent.parent / 'uploads')))
LOCAL_BASE_URL = os.environ.get('LOCAL_UPLOADS_BASE_URL', 'http://localhost:8000/uploads')

MEDIA_BUCKET_NAME = os.environ.get('MEDIA_BUCKET_NAME', '')
MEDIA_BASE_URL = os.environ.get('MEDIA_BASE_URL', '')

ALLOWED_EXTENSIONS = {'.jpg', '.jpeg', '.png', '.webp', '.gif', '.svg'}

# Nenhuma imagem enviada precisa ser maior que isso para uso no site.
MAX_DIMENSION = 1920
JPEG_QUALITY = 82
WEBP_QUALITY = 82


def _slugify(name: str) -> str:
    name = name.strip().lower()
    name = re.sub(r'[^a-z0-9.]+', '-', name)
    return re.sub(r'-{2,}', '-', name).strip('-') or 'imagem'


def _optimize_image(content: bytes, extension: str) -> bytes:
    """Downscales to MAX_DIMENSION and re-compresses so uploads stay small."""
    if extension in ('.svg', '.gif'):
        return content

    with Image.open(io.BytesIO(content)) as image:
        image = ImageOps.exif_transpose(image)
        if image.width > MAX_DIMENSION or image.height > MAX_DIMENSION:
            image.thumbnail((MAX_DIMENSION, MAX_DIMENSION), Image.LANCZOS)

        buffer = io.BytesIO()
        if extension in ('.jpg', '.jpeg'):
            image = image.convert('RGB')
            image.save(buffer, format='JPEG', quality=JPEG_QUALITY, optimize=True)
        elif extension == '.webp':
            image.save(buffer, format='WEBP', quality=WEBP_QUALITY)
        else:
            image.save(buffer, format='PNG', optimize=True)
        return buffer.getvalue()


async def save_upload(file: UploadFile, category: str) -> str:
    original_name = file.filename or 'imagem'
    extension = Path(original_name).suffix.lower()
    if extension not in ALLOWED_EXTENSIONS:
        raise ValueError(f'Formato de imagem não suportado: {extension or "desconhecido"}')

    stem = _slugify(Path(original_name).stem)
    filename = f'{stem}-{uuid.uuid4().hex[:8]}{extension}'
    category = _slugify(category or 'geral')
    content = await file.read()
    try:
        content = _optimize_image(content, extension)
    except Exception as exc:
        raise ValueError('Não foi possível processar essa imagem.') from exc

    if USE_LOCAL_STORAGE:
        target_dir = UPLOADS_DIR / category
        target_dir.mkdir(parents=True, exist_ok=True)
        (target_dir / filename).write_bytes(content)
        return f'{LOCAL_BASE_URL}/{category}/{filename}'

    import boto3

    s3 = boto3.client('s3')
    key = f'{category}/{filename}'
    s3.put_object(Bucket=MEDIA_BUCKET_NAME, Key=key, Body=content, ContentType=file.content_type or 'application/octet-stream')
    return f'{MEDIA_BASE_URL}/{key}'
