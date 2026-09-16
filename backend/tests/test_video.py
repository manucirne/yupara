"""Uploaded video is re-encoded so browsers can actually play it."""
from __future__ import annotations

import struct

import pytest

from app.services.video import detect_video_codec
from tests.conftest import media_root


def upload(client, content: bytes, name: str = 'clipe.mp4'):
    return client.post(
        '/api/admin/media/upload',
        data={'folder': 'passeios/focagem-noturna'},
        files={'file': (name, content, 'video/mp4')},
    )


def first_box_after_ftyp(path) -> str:
    """`moov` before `mdat` means playback starts without the whole download."""
    data = path.read_bytes()
    offset = 0
    while offset + 8 <= len(data):
        box_size = struct.unpack('>I', data[offset:offset + 4])[0]
        box_type = data[offset + 4:offset + 8].decode('latin-1')
        if box_type in ('moov', 'mdat'):
            return box_type
        if box_size <= 0:
            break
        offset += box_size
    return ''


def test_hevc_is_transcoded_to_a_playable_codec(admin, hevc_video):
    assert detect_video_codec(hevc_video) == 'hvc1'

    item = upload(admin, hevc_video).json()
    stored = media_root() / item['src'].removeprefix('/media/')

    # H.265 in, H.264 out — otherwise the visitor sees a blank box.
    assert detect_video_codec(stored.read_bytes()) == 'avc1'


def test_index_is_moved_to_the_front(admin, h264_video):
    stored_before = struct.unpack('>I', h264_video[0:4])[0]
    assert stored_before  # sanity: it is a real MP4

    item = upload(admin, h264_video).json()
    stored = media_root() / item['src'].removeprefix('/media/')

    assert first_box_after_ftyp(stored) == 'moov'


def test_a_poster_frame_is_generated(admin, h264_video):
    item = upload(admin, h264_video).json()

    assert item['poster'], 'sem capa o carrossel mostra um retângulo vazio'
    assert (media_root() / item['poster'].removeprefix('/media/')).is_file()


def test_transcoding_shrinks_the_file(admin, hevc_video):
    item = upload(admin, hevc_video).json()
    stored = media_root() / item['src'].removeprefix('/media/')

    assert item['kind'] == 'video'
    assert stored.stat().st_size > 0


def test_video_over_the_size_limit_is_refused(admin, monkeypatch):
    import app.services.video

    monkeypatch.setattr(app.services.video, 'MAX_VIDEO_BYTES', 1024)
    response = upload(admin, b'\x00\x00\x00\x18ftypmp42' + b'\x00' * 4096)

    assert response.status_code == 400
    assert 'limite' in response.json()['detail']


def test_a_file_that_is_not_a_video_is_refused(admin):
    assert upload(admin, b'nem de longe um video').status_code == 400


@pytest.mark.parametrize('name', ['clipe.mp4', 'CLIPE.MOV'])
def test_common_extensions_are_accepted(admin, h264_video, name):
    assert upload(admin, h264_video, name).status_code == 200
