# Yuparã

Template de site de turismo comunitário com área administrativa. O conteúdo
inteiro — passeios, hospedagens, pessoas, galerias, textos, imagens, cores e
menu — é editável pelo admin, com pré-visualização ao vivo antes de salvar.

## Como rodar

### Backend

```bash
cd backend
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env          # ajuste se quiser
uvicorn app.main:app --reload --port 8000
```

Na primeira execução o backend cria o conteúdo padrão e uma conta de admin.
**A senha aparece uma única vez no log** — anote:

```
Admin criado: admin@yupara.com / senha temporária: xxxxxxxx
(anote agora — ela não será mostrada de novo e deve ser trocada no primeiro acesso)
```

Para definir a senha você mesma, coloque `ADMIN_PASSWORD` no `.env` antes de subir.

Em desenvolvimento o segredo do JWT é gerado uma vez e guardado em
`backend/.data/dev-jwt-secret`, para que o `--reload` não derrube a sessão a
cada arquivo salvo.

### Frontend

```bash
cd frontend
npm install
npm run dev -- --port 5173
```

- Site: <http://localhost:5173/>
- Admin: <http://localhost:5173/admin>

### Testes

```bash
cd backend && pytest        # 46 testes: upload, autenticação, conteúdo
cd frontend && npm run build   # inclui tsc -b
```

## Estrutura

```
backend/app/
  config.py        toda variável de ambiente resolvida em um lugar só
  security.py      hash de senha e token de sessão
  deps.py          autenticação por cookie + verificação de CSRF
  models/          media, content, site, auth
  routes/          public, auth, admin, media
  services/        media_storage, images, video, content, ratelimit, slugs
  store/           seed (conteúdo padrão), bootstrap, migrations
frontend/src/
  api/             cliente HTTP, tipos, chamadas
  site/            o site público
    media/         Media, Carousel, Gallery, VideoPlayer, LiteEmbed
    pages/         uma página por arquivo
    navigation.ts  monta o menu a partir do conteúdo
  admin/           painel: fields/, sections/, draft.ts, preview.tsx
  styles/          base, site, components, admin
```

## Mídia

Existe **uma raiz de mídia**, organizada pelo conteúdo a que pertence:

```
frontend/public/media/
  passeios/canoagem/canoa-ao-amanhecer.jpg      # + variantes -400/-800/-1600.webp
  hospedagens/cabana-ribeirinha/
  pessoas/vilson/
  galerias/home/
  paginas/home/ paginas/contato/ ...
  site/
```

- **Nomes legíveis**, derivados do arquivo enviado; repetições viram `-2`, `-3`.
- **Redimensionamento automático** no envio: um master limitado a 1600px mais
  variantes WebP de 400/800/1600px usadas em `srcset`. Uma foto de celular de
  1 MB vira ~86 KB na largura que o visitante realmente precisa.
- **URLs relativas** (`/media/...`): iguais em desenvolvimento e em produção.
- A pasta acompanha o `id` do item, que é o primeiro slug. Renomear um passeio
  **não** move as fotos já enviadas.
- Em produção, o mesmo caminho é o prefixo `media/` do bucket do site, servido
  pelo CloudFront — a Lambda nunca serve mídia.

### Vídeo

Carrosséis e galerias aceitam vídeo do mesmo jeito que aceitam foto.

**Arquivo** MP4/WebM/MOV, até 300 MB — esse é o tamanho *antes* da conversão.
Todo vídeo enviado é reconvertido no servidor, porque um arquivo direto do
celular tem três problemas que o tornam inútil na web:

| Problema | O que acontece | Correção |
| --- | --- | --- |
| Codec H.265/HEVC | iPhone grava assim; a maioria dos navegadores não decodifica, e o visitante vê um retângulo em branco que não toca | reconvertido para H.264 |
| Índice (`moov`) no fim | o navegador precisa baixar o arquivo inteiro antes de exibir qualquer coisa | `+faststart` move o índice para o começo |
| Bitrate de gravação | 12 Mbps para um vídeo que será visto num quadro pequeno | resolução limitada a 1280px e CRF 26 |

Na prática: um clipe de 30 s em 1080p HEVC sai de **47 MB para 1,1 MB** em
~7 segundos, e passa a tocar em qualquer navegador. A capa é extraída
automaticamente, então o carrossel mostra o vídeo em vez de um vazio.

O `ffmpeg` vem do pacote `imageio-ffmpeg` (binário estático via pip), sem
precisar instalar nada no sistema. Se ele faltar, o envio de um vídeo em codec
não reproduzível é **recusado com explicação**, em vez de guardar um arquivo
que ninguém consegue assistir.

Para vídeos enviados antes disso existir:

```bash
cd backend
python scripts/reprocess_videos.py            # mostra o que faria
python scripts/reprocess_videos.py --apply    # converte no lugar
```

**Link** do YouTube ou Vimeo também funciona. O site mostra a capa e só carrega
o player de terceiro quando alguém clica em play.

## Admin

- **Pré-visualização ao vivo**: o site real, num iframe ao lado do formulário,
  atualizando conforme você digita. Alterna entre computador e celular. Nada
  é enviado até você clicar em **Salvar**; **Descartar** volta tudo.
- Sem campos técnicos: slug e rota saem do título, a ordem sai de arrastar a
  lista, publicar é um interruptor.
- Fotos e vídeos entram arrastando; atributos e checklists são campos de
  verdade (antes era preciso digitar `Chave: Valor` e prefixar com `!`).

## Menu

Montado automaticamente a partir do conteúdo publicado: criou um passeio, ele
aparece no submenu. Cada seção mostra os primeiros N itens (destaques primeiro)
e um “Ver todos”. O N fica em **Marca e menu** no admin.

## Segurança

| Item | Como está |
| --- | --- |
| Segredo do JWT | Obrigatório. Fora de `APP_ENV=dev` a aplicação **não sobe** sem `ADMIN_JWT_SECRET` |
| Sessão | Cookie `HttpOnly` + `Secure` + `SameSite` — o JavaScript da página não lê o token |
| Duração da sessão | 2 h de ociosidade, deslizando enquanto você trabalha; se ainda assim expirar, o admin pede a senha sem descartar o rascunho |
| CSRF | Token de dupla submissão exigido em toda escrita |
| CORS | Lista explícita em `ALLOWED_ORIGINS`; nunca `*` |
| Força bruta | Bloqueio por IP e por e-mail após 5 tentativas, contado na própria tabela |
| Enumeração de usuário | Login em tempo constante: e-mail inexistente custa o mesmo que senha errada |
| Senha | Mínimo 12 caracteres, SHA-256 antes do bcrypt (que trunca em 72 bytes) |
| Troca de senha | Invalida todas as sessões antigas |
| Rascunhos | `/api/content` só devolve publicado; a visão completa exige sessão |
| Upload | Tipo verificado pelo conteúdo (não pela extensão), SVG recusado, limite de tamanho, proteção contra decompression bomb e travessia de caminho |

Gere o segredo com:

```bash
python -c "import secrets; print(secrets.token_urlsafe(48))"
```

## Migração automática

`app/store/migrations.py` roda a cada início e é idempotente. Ele converte
dados de versões anteriores: `PRODUCT` vira `TOUR`, `images: [url]` vira
`media: [MediaItem]`, e as URLs absolutas `http://localhost:8000/uploads/...`
que ficavam gravadas no banco são reescritas para `/media/...`, movendo os
arquivos para a pasta do conteúdo. Não é preciso rodar nada à mão.

Para recomeçar do zero em desenvolvimento, apague `backend/.data/table.json`.

## Produção

Um único workflow — `.github/workflows/deploy.yml` — sobe tudo na ordem certa,
em push para `main` ou manualmente. A ordem importa porque os stacks se
referenciam em círculo: o backend importa o bucket e a distribuição do
frontend, e o frontend precisa do endpoint da API para servir `/api/*`. O
workflow resolve isso deployando o stack de frontend duas vezes; no primeiro
deploy o backend ainda não existe e o comportamento `/api/*` só aparece no
passo final. Nos deploys seguintes esse passo não muda nada.

| Stack | Arquivo | O que cria |
| --- | --- | --- |
| `yupara-dynamodb` | `cloudformation/05-dynamodb.yaml` | tabela, `PAY_PER_REQUEST` |
| `yupara-frontend` | `cloudformation/02-frontend.yaml` | bucket do site, CloudFront, ACM, Route 53 |
| `yupara-backend` | `cloudformation/04-backend.yaml` | Lambda, HTTP API, bucket de artefatos |

### API sob o mesmo domínio

O CloudFront tem uma segunda origin apontando para o API Gateway e um cache
behavior para `/api/*`, sem cache, com a política `AllViewerExceptHostHeader`
— que encaminha cookies e o `X-CSRF-Token`, e deixa o `Host` de fora porque o
API Gateway responde 403 se receber o Host do site. Com site e API no mesmo
domínio, o cookie é first-party: não há CORS e `SameSite=lax` basta.

Por isso o build de produção não define `VITE_API_URL`. O cliente cai sozinho
em caminhos relativos quando o build não é de desenvolvimento
(`import.meta.env.DEV`), então um deploy que esqueça a variável continua
funcionando em vez de apontar para `localhost` silenciosamente.

### Rotas do SPA na borda

Uma CloudFront Function serve o `index.html` para caminhos sem extensão. O que
existia antes — `CustomErrorResponses` mapeando 403 e 404 para `/index.html` —
**não** serve aqui: essa configuração vale para a distribuição inteira,
inclusive `/api/*`, e transformaria um 404 legítimo da API em HTML com status
200. O admin nunca veria o erro.

### Pacote da Lambda

O binário do ffmpeg tem ~76 MB e `update-function-code --zip-file` aceita 50 MB.
O workflow sobe o zip para um bucket de artefatos e usa `--s3-bucket`, onde o
limite é 250 MB descompactado.

Quatro dependências ficam de fora do pacote:

| Fora | Por quê |
| --- | --- |
| `pytest`, `httpx` | só rodam nos testes |
| `boto3` | já vem no runtime `python3.12` da Lambda (~30 MB) |
| `uvicorn` | só serve para rodar local; na Lambda quem serve o ASGI é o Mangum. Sai junto o `uvloop`, 16 MB que nunca são importados |

Sem esse corte o pacote fica em 196 MB descompactado, perto demais do limite de
250 MB. Com ele, 126 MB — e o zip cai para ~44 MB.

O `pip install` fixa `manylinux2014_x86_64` para não embarcar uma wheel do
runner que não carrega na Lambda.

### Antes do primeiro deploy

1. `ADMIN_JWT_SECRET` e `AWS_DEPLOY_ROLE_ARN` em Settings → Secrets.
2. `YUPARA_DOMAIN_NAME` em Settings → Variables.
3. O stack de DNS (`manucirne-dns-budget`) precisa existir — ele exporta o
   `HostedZoneId` usado pelo certificado e pelo registro A.

### Levando o conteúdo de desenvolvimento

O `backend/.data/table.json` está no `.gitignore` e nunca chega ao deploy. Sem
importá-lo, a tabela sobe vazia e o `bootstrap()` semeia o conteúdo **padrão do
template**, não os seus textos:

```bash
cd backend
python scripts/import_content.py            # mostra o que faria
python scripts/import_content.py --apply    # grava
```

A conta admin local não vai junto por padrão — o hash da senha de
desenvolvimento não deve virar a senha de produção. A conta de produção nasce
no primeiro start, com `ADMIN_PASSWORD` ou com uma senha aleatória mostrada uma
vez no log.

As imagens são diferentes: `frontend/public/media/` é versionado, então a mídia
semente vai no deploy. O workflow a envia com um `sync` separado, **sem**
`--delete`, e exclui `media/*` do sync do site. Isso é o que impede cada deploy
de frontend de apagar tudo que foi enviado pelo painel em produção — a mídia do
admin vive no mesmo bucket e nunca está em `dist/`.

### Custo

Nada nesta arquitetura cobra por ficar parado: DynamoDB é `PAY_PER_REQUEST`,
Lambda e API Gateway cobram por requisição, e o CloudFront tem 1 TB/mês de
saída grátis. O único custo fixo é a hosted zone do Route 53, USD 0,50/mês.
Para um site de tráfego baixo o total fica na casa de centavos; sem nenhum free
tier, em torno de USD 1,20/mês. O budget de USD 5 em
`aws-cloudformation/01-dns-budget.yaml` alerta em 80%.

Três coisas que cresceriam sozinhas estão contidas: o log group da Lambda é
declarado com retenção de 14 dias (criado pela própria Lambda, nasceria com
"never expire"), o bucket do site expira versões não-correntes em 30 dias, e o
bucket de artefatos expira zips em 14 dias.

Para vídeos longos em escala, considere AWS MediaConvert em vez de converter
dentro da Lambda.

## Observações

- O Figma de referência não pôde ser consultado (retornou 403, sem credencial
  disponível). O visual atual foi preservado como estava.
- `frontend/public/assets/originais-viagem/` guarda as fotos originais da
  viagem; não é usado pelo site nem enviado para produção.
