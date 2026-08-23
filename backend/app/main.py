from mangum import Mangum

from app.routes import app

handler = Mangum(app)
