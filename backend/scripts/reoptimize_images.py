"""Refaz as variantes WebP das fotos com as larguras e qualidades atuais.

Serve para as fotos que já estão em `frontend/public/media/` (as que vão junto
com o repositório e o deploy sincroniza para o bucket). Cada foto base
(`canoa.jpg`) gera de novo `canoa-400.webp`, `-800`, `-1200` e `-1600`.
A foto base não muda: ela é a fonte e o fallback.

Roda de `backend/`:

    python scripts/reoptimize_images.py           # mostra o ganho, não grava
    python scripts/reoptimize_images.py --apply   # grava
"""
from __future__ import annotations

import argparse
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from PIL import Image, ImageOps  # noqa: E402

from app.config import IMAGE_WIDTHS, MEDIA_DIR  # noqa: E402
from app.services.images import _encode, _resized, variant_filename  # noqa: E402

VARIANT_RE = re.compile(r'-\d+\.webp$')
BASE_SUFFIXES = {'.jpg', '.jpeg', '.png', '.webp'}


def bases(root: Path):
    for path in sorted(root.rglob('*')):
        if path.is_file() and path.suffix.lower() in BASE_SUFFIXES and not VARIANT_RE.search(path.name):
            # Só fotos que já tinham variantes: arquivos soltos não são mídia do site.
            if (path.parent / variant_filename(path.stem, 400)).exists():
                yield path


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument('--apply', action='store_true')
    parser.add_argument('--root', type=Path, default=MEDIA_DIR)
    args = parser.parse_args()

    before = after = count = 0
    per_width: dict[int, list[int]] = {w: [0, 0] for w in IMAGE_WIDTHS}
    for base in bases(args.root):
        with Image.open(base) as source:
            image = ImageOps.exif_transpose(source)
            image.load()
        for width in IMAGE_WIDTHS:
            target = base.parent / variant_filename(base.stem, width)
            old = target.stat().st_size if target.exists() else 0
            data = _encode(_resized(image, width), 'WEBP', width)
            before += old
            after += len(data)
            per_width[width][0] += old
            per_width[width][1] += len(data)
            if args.apply:
                target.write_bytes(data)
        count += 1

    for width, (old, new) in per_width.items():
        print(f'  {width}px: {old / 1e6:.1f} MB -> {new / 1e6:.1f} MB')
    print(f'{count} fotos, variantes {before / 1e6:.1f} MB -> {after / 1e6:.1f} MB'
          f'{"" if args.apply else "  (simulação; use --apply para gravar)"}')


if __name__ == '__main__':
    main()
