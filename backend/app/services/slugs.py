"""Readable, URL-safe identifiers.

Media folders are named after the content they belong to, so slugs are what
keeps `media/passeios/canoagem/` from turning back into a pile of hashes.
"""
from __future__ import annotations

import re
import unicodedata

# A path segment we are willing to create or read. Deliberately strict:
# `category` used to flow straight into a filesystem path, and `_slugify('..')`
# returned '..', which escaped the media root.
SEGMENT_PATTERN = re.compile(r'^[a-z0-9][a-z0-9-]*$')


def slugify(value: str, fallback: str = 'item') -> str:
    """'Canoagem à noite' -> 'canoagem-a-noite'."""
    normalized = unicodedata.normalize('NFKD', value or '')
    ascii_only = normalized.encode('ascii', 'ignore').decode('ascii').lower()
    cleaned = re.sub(r'[^a-z0-9]+', '-', ascii_only).strip('-')
    cleaned = re.sub(r'-{2,}', '-', cleaned)
    return cleaned or fallback


def is_safe_segment(segment: str) -> bool:
    return bool(SEGMENT_PATTERN.match(segment))


def safe_segments(*parts: str) -> list[str]:
    """Validate a media path that is already made of slugs.

    Rejects rather than sanitises: callers build these paths from slugs the
    server generated, so anything else is a mistake or an attack and should
    surface as a 400 instead of quietly creating an odd directory. (Slugifying
    first would turn `..%2f..%2fx` into the acceptable-looking `2f-2fx`.)
    """
    segments: list[str] = []
    for part in parts:
        # Empty pieces are not skipped: they are what an absolute path
        # ('/etc') or a doubled slash looks like after splitting, and silently
        # dropping them would turn those into acceptable relative paths.
        for raw in str(part).split('/'):
            if not is_safe_segment(raw):
                raise ValueError(f'Caminho de mídia inválido: {raw!r}')
            segments.append(raw)
    if not segments:
        raise ValueError('Caminho de mídia vazio.')
    return segments


def unique_name(stem: str, extension: str, taken: set[str]) -> str:
    """`foto.jpg`, then `foto-2.jpg`, `foto-3.jpg` — never a random hash."""
    candidate = f'{stem}{extension}'
    counter = 2
    while candidate in taken:
        candidate = f'{stem}-{counter}{extension}'
        counter += 1
    return candidate
