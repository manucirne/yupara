"""Test fixtures.

Environment is set before importing the app because `app.config` resolves
every setting at import time — that is also what makes the missing-secret
check fail fast in production.
"""
from __future__ import annotations

import os
import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))


@pytest.fixture
def api(tmp_path, monkeypatch):
    """A FastAPI client backed by a throwaway table and media root."""
    monkeypatch.setenv('APP_ENV', 'dev')
    monkeypatch.setenv('ADMIN_JWT_SECRET', 'test-secret-not-used-anywhere-else')
    monkeypatch.setenv('ADMIN_EMAIL', 'admin@teste.com')
    monkeypatch.setenv('ADMIN_PASSWORD', 'senha-de-teste-123')
    monkeypatch.setenv('LOCAL_DATA_FILE', str(tmp_path / 'table.json'))
    monkeypatch.setenv('MEDIA_DIR', str(tmp_path / 'media'))

    for name in [module for module in sys.modules if module == 'app' or module.startswith('app.')]:
        del sys.modules[name]

    from fastapi.testclient import TestClient

    from app.main import app

    with TestClient(app) as client:
        yield client


@pytest.fixture
def admin(api):
    """A signed-in client that carries the CSRF header on every write."""
    response = api.post('/api/auth/login', json={'email': 'admin@teste.com', 'password': 'senha-de-teste-123'})
    assert response.status_code == 200, response.text
    api.headers.update({'X-CSRF-Token': response.json()['csrf_token']})
    return api


@pytest.fixture
def photo():
    """A JPEG large enough that resizing is actually exercised."""
    import io

    from PIL import Image

    buffer = io.BytesIO()
    Image.new('RGB', (2400, 1600), (30, 90, 70)).save(buffer, format='JPEG')
    return buffer.getvalue()


def media_root() -> Path:
    from app.config import MEDIA_DIR

    return MEDIA_DIR


def _encode(args: list[str], target) -> bytes:
    """Build a tiny clip with the bundled ffmpeg for the video tests."""
    import subprocess

    from app.services.video import _ffmpeg

    ffmpeg = _ffmpeg()
    subprocess.run(
        [ffmpeg, '-hide_banner', '-loglevel', 'error', '-f', 'lavfi',
         '-i', 'testsrc=duration=2:size=640x480:rate=10', *args, '-y', str(target)],
        check=True, timeout=120,
    )
    return target.read_bytes()


@pytest.fixture
def hevc_video(api, tmp_path):
    """An H.265 clip, like an iPhone recording: browsers cannot play it."""
    return _encode(['-c:v', 'libx265', '-tag:v', 'hvc1', '-crf', '30'], tmp_path / 'hevc.mp4')


@pytest.fixture
def h264_video(api, tmp_path):
    """H.264, but with the index at the end — ffmpeg's default for MP4."""
    return _encode(['-c:v', 'libx264', '-crf', '30'], tmp_path / 'h264.mp4')
