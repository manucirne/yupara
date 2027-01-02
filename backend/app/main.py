from __future__ import annotations

import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware

from app.config import ALLOWED_ORIGINS, APP_ENV, CSRF_HEADER
from app.db import table
from app.routes import admin, auth, media, public, requests
from app.store import bootstrap

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger('yupara')


@asynccontextmanager
async def lifespan(_: FastAPI):
    bootstrap(table)
    logger.info('Yuparã API pronta (APP_ENV=%s).', APP_ENV)
    yield


app = FastAPI(title='Yuparã admin API', version='0.3.0', lifespan=lifespan)

# Explicit origins, never '*': the session travels on a cookie, and a wildcard
# origin cannot be combined with credentials.
app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allow_headers=['Content-Type', CSRF_HEADER],
)


@app.middleware('http')
async def security_headers(request: Request, call_next):
    response = await call_next(request)
    response.headers.setdefault('X-Content-Type-Options', 'nosniff')
    response.headers.setdefault('Referrer-Policy', 'strict-origin-when-cross-origin')
    if request.url.path.startswith('/api/'):
        response.headers.setdefault('Cache-Control', 'no-store')
    return response


app.include_router(public.router)
app.include_router(auth.router)
app.include_router(admin.router)
app.include_router(media.router)
app.include_router(requests.public_router)
app.include_router(requests.admin_router)
