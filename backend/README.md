# Backend

API administrativa em FastAPI, executada na AWS Lambda por meio do Mangum.

Instalação local:

```bash
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload
```