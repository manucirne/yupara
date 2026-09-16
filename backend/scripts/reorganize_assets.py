"""One-shot: move the bundled assets into the content-shaped media root.

    frontend/public/assets/conteudo/passeios/canoagem.jpg
      -> frontend/public/media/passeios/canoagem/canoagem.jpg  (+ WebP variants)

Idempotent: a file that already exists at the destination is skipped, so this
can be re-run after adding new assets. Run from `backend/`:

    python scripts/reorganize_assets.py
"""
from __future__ import annotations

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.config import REPO_ROOT  # noqa: E402
from app.services import images, media_storage  # noqa: E402

PUBLIC = REPO_ROOT / 'frontend' / 'public'
CONTENT = PUBLIC / 'assets' / 'conteudo'

# Page heroes and other single images that belong to a page, not to an item.
PAGE_FILES: dict[str, tuple[str, ...]] = {
    'home/hero-rio-negro.jpg': ('paginas', 'home'),
    'contato/hero-contato.jpg': ('paginas', 'contato'),
    'hospedagens/hero-hospedagens.jpg': ('paginas', 'hospedagens'),
    'comunidade/hero-comunidade.jpg': ('paginas', 'comunidade'),
    'comunidade/vida-na-comunidade.jpg': ('paginas', 'comunidade'),
    'passeios/hero-passeios.jpg': ('paginas', 'passeios'),
    'comunidade/vilson.jpg': ('pessoas', 'vilson'),
}

# Files outside assets/conteudo, with the name they should end up with.
EXTRA_FILES: dict[str, tuple[tuple[str, ...], str]] = {
    'assets/yuparalogo1.png': (('site',), 'yupara-logo.png'),
    'assets/yuparagray1.png': (('site',), 'yupara-logo-cinza.png'),
    'assets/yuparafundobranco.jpeg': (('site',), 'yupara-fundo-branco.jpg'),
}


def convert(source: Path, segments: tuple[str, ...], target_name: str) -> str:
    folder = list(segments)
    if target_name in media_storage.existing_names(folder):
        return f'= {"/".join(folder)}/{target_name} (já existe)'
    media = images.process_image(source.read_bytes(), target_name, folder)
    return f'+ {media.src}'


def main() -> None:
    if not CONTENT.is_dir():
        print(f'Nada a fazer: {CONTENT} não existe.')
        return

    report: list[str] = []

    for relative, segments in PAGE_FILES.items():
        source = CONTENT / relative
        if source.is_file():
            report.append(convert(source, segments, source.name))

    # Every other tour picture gets its own folder, named after the tour.
    for source in sorted((CONTENT / 'passeios').glob('*.jpg')):
        if f'passeios/{source.name}' in PAGE_FILES:
            continue
        report.append(convert(source, ('passeios', source.stem), source.name))

    for source in sorted((CONTENT / 'galeria').glob('*.jpg')):
        report.append(convert(source, ('galerias', 'home'), source.name))

    for relative, (segments, target_name) in EXTRA_FILES.items():
        source = PUBLIC / relative
        if source.is_file():
            report.append(convert(source, segments, target_name))

    for line in report:
        print(line)
    print(f'\n{len(report)} arquivo(s) processado(s).')


if __name__ == '__main__':
    main()
