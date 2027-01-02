"""Turns an uploaded photo into web-sized, responsive files.

A phone photo is routinely 4000px / 6MB. Storing it untouched is what makes a
site feel slow, so every upload is downscaled and re-encoded here, and a set of
WebP variants is written next to it for `srcset`.

Naming convention, mirrored by `variantUrl()` in the frontend:

    canoa.jpg        original format, capped at the largest width (fallback)
    canoa-400.webp   responsive variants
    canoa-800.webp
    canoa-1200.webp
    canoa-1600.webp
"""
from __future__ import annotations

import io
from pathlib import Path

from PIL import Image, ImageOps, UnidentifiedImageError

from app.config import IMAGE_QUALITY, IMAGE_WIDTHS, MAX_IMAGE_BYTES, WEBP_METHOD, WEBP_QUALITY
from app.models.media import MediaItem
from app.services import media_storage
from app.services.slugs import slugify

# Guard against decompression bombs: a small file can declare a huge canvas.
Image.MAX_IMAGE_PIXELS = 64_000_000

# Formats we accept, mapped to the extension of the fallback file. SVG is
# absent on purpose: it is script-capable markup, not a picture.
FALLBACK_EXTENSION = {
    'JPEG': '.jpg',
    'PNG': '.png',
    'WEBP': '.webp',
    'GIF': '.gif',
}


def variant_filename(stem: str, width: int) -> str:
    return f'{stem}-{width}.webp'


def _decode(content: bytes) -> Image.Image:
    try:
        image = Image.open(io.BytesIO(content))
        image.load()
    except Image.DecompressionBombError as exc:
        raise ValueError('Imagem grande demais para ser processada.') from exc
    except (UnidentifiedImageError, OSError) as exc:
        raise ValueError('Arquivo não é uma imagem válida.') from exc
    return image


def process_image(content: bytes, original_name: str, segments: list[str], alt: str = '') -> MediaItem:
    if len(content) > MAX_IMAGE_BYTES:
        raise ValueError(f'Imagem acima do limite de {MAX_IMAGE_BYTES // (1024 * 1024)} MB.')

    image = _decode(content)
    # Trust the decoded format, never the uploaded filename extension.
    source_format = (image.format or '').upper()
    if source_format not in FALLBACK_EXTENSION:
        raise ValueError(f'Formato de imagem não suportado: {source_format or "desconhecido"}.')

    stem = slugify(Path(original_name).stem, fallback='imagem')
    extension = FALLBACK_EXTENSION[source_format]
    filename = media_storage.reserve_name(segments, stem, extension)
    stem = Path(filename).stem

    # Animated GIFs lose their animation on re-encode; store them untouched.
    if source_format == 'GIF' and getattr(image, 'is_animated', False):
        src = media_storage.write(segments, filename, content)
        return MediaItem(kind='image', src=src, widths=[], alt=alt)

    image = ImageOps.exif_transpose(image)
    largest = max(IMAGE_WIDTHS)

    fallback = _resized(image, largest)
    media_storage.write(segments, filename, _encode(fallback, source_format))

    # Every declared width gets a file, even when the source is smaller (it is
    # then written at its natural size). That keeps `srcset` URLs guaranteed to
    # resolve instead of depending on the original photo's dimensions.
    for width in IMAGE_WIDTHS:
        variant = _resized(image, width)
        media_storage.write(segments, variant_filename(stem, width), _encode(variant, 'WEBP', width))

    return MediaItem(
        kind='image',
        src=media_storage.url_for(segments, filename),
        widths=list(IMAGE_WIDTHS),
        alt=alt,
    )


def _resized(image: Image.Image, width: int) -> Image.Image:
    if image.width <= width:
        return image.copy()
    height = round(image.height * width / image.width)
    return image.resize((width, height), Image.LANCZOS)


def _encode(image: Image.Image, target_format: str, width: int | None = None) -> bytes:
    buffer = io.BytesIO()
    if target_format == 'WEBP':
        image.convert('RGBA' if _has_alpha(image) else 'RGB').save(
            buffer, format='WEBP', quality=WEBP_QUALITY.get(width or 0, IMAGE_QUALITY), method=WEBP_METHOD
        )
    elif target_format == 'JPEG':
        image.convert('RGB').save(buffer, format='JPEG', quality=IMAGE_QUALITY, optimize=True, progressive=True)
    elif target_format == 'GIF':
        image.save(buffer, format='GIF')
    else:
        image.save(buffer, format='PNG', optimize=True)
    return buffer.getvalue()


def _has_alpha(image: Image.Image) -> bool:
    return image.mode in ('RGBA', 'LA') or (image.mode == 'P' and 'transparency' in image.info)
