"""Re-encode videos that were stored before transcoding existed.

Finds every video already referenced by the content and fixes the ones a
browser cannot play well: HEVC recordings from phones, files whose `moov`
index sits at the end (which forces the whole file to download before anything
appears), and clips with no poster frame.

Idempotent — a video that is already H.264, faststart and has a poster is left
alone. Run from `backend/`:

    python scripts/reprocess_videos.py            # mostra o que faria
    python scripts/reprocess_videos.py --apply    # aplica
"""
from __future__ import annotations

import struct
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app import repository  # noqa: E402
from app.config import MEDIA_DIR, MEDIA_URL_PREFIX  # noqa: E402
from app.db import table  # noqa: E402
from app.services import video as video_service  # noqa: E402

# Entity type -> the field holding its media list.
COLLECTIONS = {'TOUR': 'media', 'LODGING': 'media', 'GALLERY': 'items', 'PERSON': None}


def local_path(src: str) -> Path:
    return MEDIA_DIR / src.removeprefix(f'{MEDIA_URL_PREFIX}/')


def moov_is_first(path: Path) -> bool:
    """True when playback can start without downloading the whole file."""
    size, offset = path.stat().st_size, 0
    with path.open('rb') as handle:
        while offset + 8 <= size:
            handle.seek(offset)
            header = handle.read(8)
            box_size = struct.unpack('>I', header[:4])[0]
            box_type = header[4:8]
            if box_size == 1:
                box_size = struct.unpack('>Q', handle.read(8))[0]
            if box_type == b'moov':
                return True
            if box_type == b'mdat':
                return False
            if box_size <= 0:
                return False
            offset += box_size
    return False


def needs_work(item: dict, path: Path) -> str | None:
    if not path.is_file():
        return 'arquivo ausente'
    header = path.read_bytes()[:4096]
    if header[:4] == b'\x1a\x45\xdf\xa3':
        return None  # WebM is already a web codec
    codec = video_service.detect_video_codec(path.read_bytes())
    if codec and codec not in video_service.WEB_SAFE_CODECS:
        return f'codec {codec} não reproduzível no navegador'
    if not moov_is_first(path):
        return 'índice no fim do arquivo (não inicia sem baixar tudo)'
    if not item.get('poster'):
        return 'sem imagem de capa'
    return None


def main() -> None:
    apply = '--apply' in sys.argv
    touched = 0

    for entity, field in COLLECTIONS.items():
        if field is None:
            continue
        for record in repository.list_items(table, entity):
            changed = False
            for item in record.get(field) or []:
                if item.get('kind') != 'video':
                    continue

                path = local_path(item['src'])
                reason = needs_work(item, path)
                if reason is None:
                    print(f'= {item["src"]} (ok)')
                    continue

                before = path.stat().st_size if path.is_file() else 0
                print(f'! {item["src"]}\n    motivo: {reason}')
                if not apply or not path.is_file():
                    continue

                segments = item['src'].removeprefix(f'{MEDIA_URL_PREFIX}/').split('/')[:-1]
                fixed = video_service.process_video(
                    path.read_bytes(), path.stem, segments, alt=item.get('alt', '')
                )
                item.update(src=fixed.src, poster=fixed.poster, kind='video')
                changed = True
                touched += 1
                after = local_path(fixed.src).stat().st_size
                print(f'    -> {fixed.src}  ({before / 1_048_576:.1f} MB -> {after / 1_048_576:.1f} MB)')
                if fixed.src != f'{MEDIA_URL_PREFIX}/' + '/'.join([*segments, path.name]):
                    path.unlink(missing_ok=True)
                    print('    arquivo antigo removido')

            if changed and apply:
                repository.put_item(table, entity, record['id'], record)

    print(f'\n{touched} vídeo(s) reprocessado(s).' if apply else '\nNada aplicado (use --apply).')


if __name__ == '__main__':
    main()
