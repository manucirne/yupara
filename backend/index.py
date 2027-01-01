"""AWS Lambda entrypoint."""
from mangum import Mangum

from app.main import app

handler = Mangum(app)

__all__ = ['handler']
