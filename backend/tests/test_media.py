"""Upload safety and image processing."""
from __future__ import annotations

import pytest

from tests.conftest import media_root


def upload(client, folder: str, name: str, content: bytes, content_type: str = 'image/jpeg'):
    return client.post(
        '/api/admin/media/upload',
        data={'folder': folder},
        files={'file': (name, content, content_type)},
    )


def test_upload_lands_in_the_content_folder_with_a_readable_name(admin, photo):
    response = upload(admin, 'passeios/canoagem', 'Foto do Rio Negro.JPG', photo)
    assert response.status_code == 200, response.text
    item = response.json()

    assert item['src'] == '/media/passeios/canoagem/foto-do-rio-negro.jpg'
    assert item['kind'] == 'image'
    assert item['widths'] == [400, 800, 1200, 1600]


def test_every_declared_width_exists_on_disk(admin, photo):
    upload(admin, 'passeios/canoagem', 'foto.jpg', photo)
    folder = media_root() / 'passeios' / 'canoagem'

    # srcset URLs must always resolve, whatever the original size was.
    assert {entry.name for entry in folder.iterdir()} == {
        'foto.jpg', 'foto-400.webp', 'foto-800.webp', 'foto-1200.webp', 'foto-1600.webp',
    }


def test_large_photo_is_downscaled(admin, photo):
    from PIL import Image

    upload(admin, 'passeios/canoagem', 'foto.jpg', photo)
    with Image.open(media_root() / 'passeios' / 'canoagem' / 'foto.jpg') as saved:
        assert saved.width == 1600  # not the 2400 that was uploaded


def test_second_file_with_the_same_name_is_numbered(admin, photo):
    first = upload(admin, 'passeios/canoagem', 'foto.jpg', photo).json()
    second = upload(admin, 'passeios/canoagem', 'foto.jpg', photo).json()

    assert first['src'].endswith('/foto.jpg')
    assert second['src'].endswith('/foto-2.jpg')


@pytest.mark.parametrize('folder', ['../../../etc', 'passeios/../../segredo', '..', 'Passeios/Canoagem', '/etc'])
def test_path_traversal_is_rejected(admin, photo, folder):
    response = upload(admin, folder, 'foto.jpg', photo)

    assert response.status_code == 400
    assert not (media_root().parent / 'segredo').exists()


def test_svg_is_rejected(admin):
    svg = b'<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>'
    response = upload(admin, 'passeios/canoagem', 'logo.svg', svg, 'image/svg+xml')

    # Script-capable markup is not a picture; it used to be on the allow-list.
    assert response.status_code == 400


def test_extension_cannot_lie_about_the_content(admin):
    response = upload(admin, 'passeios/canoagem', 'foto.jpg', b'this is not an image at all')

    assert response.status_code == 400


def test_upload_requires_authentication(api, photo):
    assert upload(api, 'passeios/canoagem', 'foto.jpg', photo).status_code == 401


@pytest.mark.parametrize(
    'url,provider,video_id',
    [
        ('https://youtu.be/dQw4w9WgXcQ?t=10', 'youtube', 'dQw4w9WgXcQ'),
        ('https://www.youtube.com/watch?v=dQw4w9WgXcQ', 'youtube', 'dQw4w9WgXcQ'),
        ('https://www.youtube.com/shorts/dQw4w9WgXcQ', 'youtube', 'dQw4w9WgXcQ'),
        ('https://vimeo.com/123456789', 'vimeo', '123456789'),
    ],
)
def test_embeds_are_reduced_to_provider_and_id(admin, url, provider, video_id):
    item = admin.post('/api/admin/media/embed', json={'url': url}).json()

    assert (item['provider'], item['src'], item['kind']) == (provider, video_id, 'embed')


def test_unknown_embed_host_is_rejected(admin):
    response = admin.post('/api/admin/media/embed', json={'url': 'https://exemplo.com/video.mp4'})

    assert response.status_code == 400
