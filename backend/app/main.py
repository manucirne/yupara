from fastapi import FastAPI
from mangum import Mangum

app = FastAPI()


@app.get('/health')
def health() -> dict[str, str]:
    return {'status': 'ok'}


handler = Mangum(app)