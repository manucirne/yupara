"""Video for carousels and galleries: uploaded files and external embeds.

Phones record H.265/HEVC at full bitrate and leave the `moov` index at the end
of the file. Browsers mostly cannot decode HEVC, and an index at the end forces
the whole file to download before anything shows — which is why an untouched
phone clip appears as a blank box that never plays.

So uploads are re-encoded here: H.264 + AAC, capped resolution and bitrate,
`+faststart`. A 47 MB 1080p HEVC clip comes out around 1 MB and plays anywhere.
"""
from __future__ import annotations

import logging
import re
import shutil
import struct
import subprocess
import tempfile
from pathlib import Path
from urllib.parse import parse_qs, urlparse

from app.config import MAX_VIDEO_BYTES, MAX_VIDEO_SECONDS, VIDEO_CRF, VIDEO_MAX_WIDTH
from app.models.media import MediaItem
from app.services import images, media_storage
from app.services.slugs import slugify

logger = logging.getLogger('yupara.video')

YOUTUBE_ID = re.compile(r'^[\w-]{11}$')
VIMEO_ID = re.compile(r'^\d+$')
DURATION = re.compile(r'Duration:\s*(\d+):(\d+):(\d+\.?\d*)')

# Codecs a browser can be expected to play without transcoding.
WEB_SAFE_CODECS = {'avc1', 'av01', 'vp08', 'vp09'}


def _ffmpeg() -> str | None:
    """System ffmpeg if present, otherwise the static build shipped by pip."""
    system = shutil.which('ffmpeg')
    if system:
        return system
    try:
        import imageio_ffmpeg

        return imageio_ffmpeg.get_ffmpeg_exe()
    except Exception:  # pragma: no cover - only when the wheel is unavailable
        logger.warning('ffmpeg indisponível; vídeos não serão convertidos.')
        return None


def _sniff_container(content: bytes) -> str | None:
    """Identify the container from magic bytes, not from the file name."""
    if content[:4] == b'\x1a\x45\xdf\xa3':
        return 'webm'
    if len(content) >= 12 and content[4:8] == b'ftyp':
        return 'mp4'
    return None


def detect_video_codec(content: bytes) -> str | None:
    """Read the codec fourcc out of the MP4 `moov` atom, without ffmpeg.

    Used to give a precise error when transcoding is unavailable, instead of
    storing a file the visitor's browser will refuse to play.
    """
    offset, size = 0, len(content)
    while offset + 8 <= size:
        box_size = struct.unpack('>I', content[offset:offset + 4])[0]
        box_type = content[offset + 4:offset + 8]
        if box_size == 1:
            if offset + 16 > size:
                return None
            box_size = struct.unpack('>Q', content[offset + 8:offset + 16])[0]
        if box_type == b'moov':
            moov = content[offset:offset + box_size]
            for fourcc in (b'avc1', b'hvc1', b'hev1', b'av01', b'vp09', b'vp08', b'mp4v'):
                if fourcc in moov:
                    return fourcc.decode()
            return None
        if box_size <= 0:
            return None
        offset += box_size
    return None


def _probe_duration(ffmpeg: str, path: Path) -> float | None:
    result = subprocess.run([ffmpeg, '-hide_banner', '-i', str(path)], capture_output=True, text=True)
    match = DURATION.search(result.stderr)
    if not match:
        return None
    hours, minutes, seconds = match.groups()
    return int(hours) * 3600 + int(minutes) * 60 + float(seconds)


def _transcode(ffmpeg: str, source: Path, target: Path) -> None:
    subprocess.run(
        [
            ffmpeg, '-hide_banner', '-loglevel', 'error', '-i', str(source),
            # Cap the width, keep the aspect ratio, keep the height even (H.264 needs it).
            '-vf', f"scale='min({VIDEO_MAX_WIDTH},iw)':-2",
            '-c:v', 'libx264', '-preset', 'veryfast', '-crf', str(VIDEO_CRF),
            '-pix_fmt', 'yuv420p',
            '-c:a', 'aac', '-b:a', '128k',
            # Moves the index to the front so playback starts immediately.
            '-movflags', '+faststart',
            '-y', str(target),
        ],
        check=True,
        timeout=600,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.PIPE,
    )


def _poster(ffmpeg: str, source: Path, target: Path) -> bool:
    """One frame a second in, so the carousel shows the clip instead of a void."""
    try:
        subprocess.run(
            [ffmpeg, '-hide_banner', '-loglevel', 'error', '-ss', '1', '-i', str(source),
             '-frames:v', '1', '-y', str(target)],
            check=True, timeout=60, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
        )
    except (subprocess.CalledProcessError, subprocess.TimeoutExpired):
        return False
    return target.is_file() and target.stat().st_size > 0


def process_video(content: bytes, original_name: str, segments: list[str], alt: str = '') -> MediaItem:
    if len(content) > MAX_VIDEO_BYTES:
        raise ValueError(f'Vídeo acima do limite de {MAX_VIDEO_BYTES // (1024 * 1024)} MB.')

    if _sniff_container(content) is None:
        raise ValueError('Arquivo não é um vídeo MP4, WebM ou MOV válido.')

    stem = slugify(Path(original_name).stem, fallback='video')
    ffmpeg = _ffmpeg()

    if ffmpeg is None:
        return _store_without_transcoding(content, stem, segments, alt)

    with tempfile.TemporaryDirectory() as workdir:
        source = Path(workdir) / 'source'
        output = Path(workdir) / 'output.mp4'
        poster = Path(workdir) / 'poster.jpg'
        source.write_bytes(content)

        duration = _probe_duration(ffmpeg, source)
        if duration and duration > MAX_VIDEO_SECONDS:
            raise ValueError(
                f'Vídeo de {duration / 60:.0f} minutos. '
                f'O limite é {MAX_VIDEO_SECONDS // 60} minutos — corte o trecho que quiser usar.'
            )

        try:
            _transcode(ffmpeg, source, output)
        except subprocess.TimeoutExpired as exc:
            raise ValueError('A conversão do vídeo demorou demais. Tente um trecho mais curto.') from exc
        except subprocess.CalledProcessError as exc:
            detail = (exc.stderr or b'').decode('utf-8', 'replace').strip().splitlines()
            logger.warning('ffmpeg falhou: %s', detail[-1] if detail else 'sem detalhe')
            raise ValueError('Não foi possível converter esse vídeo.') from exc

        logger.info(
            'Vídeo convertido: %.1f MB -> %.1f MB',
            len(content) / 1_048_576, output.stat().st_size / 1_048_576,
        )

        filename = media_storage.reserve_name(segments, stem, '.mp4')
        stem = Path(filename).stem
        src = media_storage.write(segments, filename, output.read_bytes())

        poster_url = None
        if _poster(ffmpeg, output, poster):
            poster_url = images.process_image(poster.read_bytes(), f'{stem}-capa.jpg', segments).src

        return MediaItem(kind='video', src=src, poster=poster_url, alt=alt)


def _store_without_transcoding(content: bytes, stem: str, segments: list[str], alt: str) -> MediaItem:
    """Fallback when ffmpeg is missing: accept only what browsers can play."""
    codec = detect_video_codec(content)
    if codec and codec not in WEB_SAFE_CODECS:
        raise ValueError(
            f'Este vídeo usa o codec {codec} (comum em gravações de iPhone), que a maioria dos '
            'navegadores não reproduz, e a conversão automática está indisponível no servidor. '
            'Exporte o vídeo como H.264 e envie de novo.'
        )
    filename = media_storage.reserve_name(segments, stem, '.mp4')
    return MediaItem(kind='video', src=media_storage.write(segments, filename, content), alt=alt)


def parse_embed(url: str) -> MediaItem:
    """Accept a YouTube or Vimeo link and reduce it to provider + id.

    Storing the id (not the pasted URL) lets the site render a lightweight
    cover and only load the third-party player when someone presses play.
    """
    parsed = urlparse(url.strip())
    host = (parsed.hostname or '').lower().removeprefix('www.')
    path = parsed.path.strip('/')

    if host in ('youtube.com', 'm.youtube.com', 'youtube-nocookie.com'):
        if path.startswith(('embed/', 'shorts/', 'live/')):
            video_id = path.split('/', 1)[1].split('/')[0]
        else:
            video_id = (parse_qs(parsed.query).get('v') or [''])[0]
        if YOUTUBE_ID.match(video_id):
            return _youtube(video_id)

    if host == 'youtu.be':
        video_id = path.split('/')[0]
        if YOUTUBE_ID.match(video_id):
            return _youtube(video_id)

    if host in ('vimeo.com', 'player.vimeo.com'):
        video_id = next((part for part in path.split('/') if VIMEO_ID.match(part)), '')
        if video_id:
            return MediaItem(kind='embed', provider='vimeo', src=video_id)

    raise ValueError('Link de vídeo não reconhecido. Use um endereço do YouTube ou do Vimeo.')


def _youtube(video_id: str) -> MediaItem:
    return MediaItem(
        kind='embed',
        provider='youtube',
        src=video_id,
        poster=f'https://i.ytimg.com/vi/{video_id}/hqdefault.jpg',
    )
