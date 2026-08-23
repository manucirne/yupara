# Backend

API administrativa em FastAPI, executada na AWS Lambda por meio do Mangum.
O conteúdo (páginas, produtos, pessoas, hospedagens, blocos de texto livre,
imagens do site, tema e usuários admin) é persistido no DynamoDB usando uma
única tabela (`app/db.py` + `app/repository.py`). Uploads de imagem ficam em
`app/uploads.py`.

## Rodando localmente (sem AWS)

Não é necessário Docker nem uma conta AWS: em modo local (`USE_LOCAL_DYNAMODB=true`
e `USE_LOCAL_STORAGE=true`, ambos o padrão) o backend guarda o conteúdo num
arquivo JSON (`backend/.data/table.json`) e as imagens enviadas pelo admin em
`backend/uploads/`, servidas em `/uploads/...`. Os dados persistem entre
reinícios do servidor.

```bash
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload
```

No primeiro start, a API semeia a tabela com o conteúdo de exemplo e cria um
usuário admin (`ADMIN_EMAIL` / `ADMIN_PASSWORD`, padrão
`admin@yupara.com` / `ChangeMe123!`). Faça login em `POST /api/auth/login`
para obter um token e use `Authorization: Bearer <token>` nas rotas
`/api/admin/*`.

### Variáveis de ambiente

| Variável | Padrão | Descrição |
| --- | --- | --- |
| `USE_LOCAL_DYNAMODB` | `true` | Usa o armazenamento local em JSON em vez do DynamoDB real |
| `TABLE_NAME` | `yupara-content` | Nome da tabela DynamoDB (modo AWS) |
| `AWS_REGION` | `sa-east-1` | Região usada pelo boto3 |
| `USE_LOCAL_STORAGE` | `true` | Salva uploads em disco local em vez de S3 |
| `MEDIA_BUCKET_NAME` / `MEDIA_BASE_URL` | — | Bucket S3 e URL pública (modo AWS) |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | `admin@yupara.com` / `ChangeMe123!` | Credenciais do admin inicial |
| `ADMIN_JWT_SECRET` | `dev-secret-change-me` | Segredo usado para assinar o token — troque em produção |

## Indo para produção (DynamoDB e S3 reais)

A tabela DynamoDB e o bucket de mídia de produção ainda não existem na
infraestrutura da AWS. Antes de publicar o backend, crie a stack
`cloudformation/05-dynamodb.yaml` (tabela `yupara-content`) e configure no
Lambda `USE_LOCAL_DYNAMODB=false` e `TABLE_NAME` apontando para a tabela criada.
Para uploads, será preciso criar um bucket S3 (com uma distribuição
CloudFront ou URL pública) e configurar `USE_LOCAL_STORAGE=false`,
`MEDIA_BUCKET_NAME` e `MEDIA_BASE_URL` — essa stack ainda não foi criada.

