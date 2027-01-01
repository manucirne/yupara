"""Reads and writes the single media root.

Locally the root is `frontend/public/media/`, served by Vite. In AWS it is the
`media/` prefix of the site bucket, served by CloudFront. Both return the same
relative URL (`/media/passeios/canoagem/canoa.jpg`), so content created in
development keeps working in production — the previous implementation stored
absolute `http://localhost:8000/...` URLs in the database.
"""
from __future__ import annotations

import mimetypes
from pathlib import Path

from app.config import MEDIA_BUCKET_NAME, MEDIA_DIR, MEDIA_KEY_PREFIX, MEDIA_URL_PREFIX, USE_LOCAL_STORAGE
from app.services.slugs import safe_segments, unique_name

# Long-lived: every file name is unique within its folder, and replacing an
# image writes a new name rather than overwriting.
CACHE_CONTROL = 'public, max-age=31536000, immutable'


def url_for(segments: list[str], filename: str) -> str:
    return f'{MEDIA_URL_PREFIX}/' + '/'.join([*segments, filename])


def _local_dir(segments: list[str]) -> Path:
    target = (MEDIA_DIR / Path(*segments)).resolve()
    root = MEDIA_DIR.resolve()
    # Defence in depth: safe_segments already rejects traversal.
    if root != target and root not in target.parents:
        raise ValueError('Caminho de mídia fora da raiz permitida.')
    return target


def existing_names(segments: list[str]) -> set[str]:
    if USE_LOCAL_STORAGE:
        directory = _local_dir(segments)
        if not directory.is_dir():
            return set()
        return {entry.name for entry in directory.iterdir() if entry.is_file()}

    import boto3

    client = boto3.client('s3')
    prefix = '/'.join([MEDIA_KEY_PREFIX, *segments]) + '/'
    paginator = client.get_paginator('list_objects_v2')
    names: set[str] = set()
    for page in paginator.paginate(Bucket=MEDIA_BUCKET_NAME, Prefix=prefix):
        for item in page.get('Contents', []):
            names.add(item['Key'].rsplit('/', 1)[-1])
    return names


def write(segments: list[str], filename: str, content: bytes) -> str:
    """Store one file and return the relative URL it is served from."""
    content_type = mimetypes.guess_type(filename)[0] or 'application/octet-stream'

    if USE_LOCAL_STORAGE:
        directory = _local_dir(segments)
        directory.mkdir(parents=True, exist_ok=True)
        (directory / filename).write_bytes(content)
    else:
        import boto3

        client = boto3.client('s3')
        key = '/'.join([MEDIA_KEY_PREFIX, *segments, filename])
        client.put_object(
            Bucket=MEDIA_BUCKET_NAME,
            Key=key,
            Body=content,
            ContentType=content_type,
            CacheControl=CACHE_CONTROL,
        )

    return url_for(segments, filename)


def folder_for(owner_type: str, owner_slug: str | None = None) -> list[str]:
    """`('passeios', 'canoagem')` -> the validated segments of its folder."""
    parts = [owner_type] if owner_slug in (None, '') else [owner_type, str(owner_slug)]
    return safe_segments(*parts)


def reserve_name(segments: list[str], stem: str, extension: str) -> str:
    return unique_name(stem, extension, existing_names(segments))
