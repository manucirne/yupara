# Yuparã

Projeto local de site e admin para turismo comunitário, com arquitetura preparada para evoluir para DynamoDB + S3 em produção e usando Cognito no admin.

## Estrutura

- `frontend/`: app React/Vite do site e do painel admin
- `backend/`: API FastAPI com modelo de conteúdo e seed local
- `aws-cloudformation/`: infraestrutura AWS existente (frontend, auth, backend)

## Rodar localmente

### 1) Backend

```bash
cd /home/manucirne/tumbira/yupara/backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

Endpoints locais:

- http://localhost:8000/health
- http://localhost:8000/api/site-settings
- http://localhost:8000/api/pages
- http://localhost:8000/api/products
- http://localhost:8000/api/people
- http://localhost:8000/api/lodgings

### 2) Frontend

```bash
cd /home/manucirne/tumbira/yupara/frontend
npm install
npm run dev -- --host 0.0.0.0 --port 5173
```

Acesse:

- http://localhost:5173/
- http://localhost:5173/admin

## Modelo de conteúdo

O projeto já inclui a primeira versão do conteúdo estruturado para:

- páginas dinâmicas por rota
- produtos com atributos e checklist
- pessoas por sessão
- hospedagens por bloco
- tema com cores default e override futuro
- imagens em lista para galerias e carrossel

## Próximo passo da produção

- criar tabela DynamoDB
- adicionar S3 para imagens
- proteger endpoints do admin via Cognito
- conectar o front ao backend com autenticação

## Observação

O scaffold atual é local e funcional, mas ainda não está integrado ao DynamoDB e ao Cognito de produção. Ele prepara a base para a migração sem reescrever o projeto.
