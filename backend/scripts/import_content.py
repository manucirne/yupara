"""Copia o conteúdo do arquivo local de desenvolvimento para o DynamoDB.

O admin em produção grava direto no DynamoDB, mas o conteúdo que você escreveu
em desenvolvimento mora em `backend/.data/table.json`, que está no `.gitignore`
e nunca chega ao deploy. Sem este passo, a tabela sobe vazia e o `bootstrap()`
semeia o conteúdo padrão do template — não os seus textos.

Roda de `backend/`, com credenciais da AWS ativas:

    python scripts/import_content.py                      # mostra o que faria
    python scripts/import_content.py --apply              # grava
    python scripts/import_content.py --apply --overwrite  # grava por cima do que existe

Dois tipos de registro ficam de fora por não serem conteúdo: `RATELIMIT`, que
são contadores de tentativa de login do seu ambiente local (levá-los para
produção pode bloquear um acesso legítimo), e `USER` — o hash da sua senha de
desenvolvimento não deve virar a senha de produção. A conta de produção é
criada pelo `bootstrap()` no primeiro start, com `ADMIN_PASSWORD` ou com uma
senha aleatória mostrada uma vez no log. Use `--include-users` se quiser mesmo
levar a conta local junto.
"""
from __future__ import annotations

import argparse
import json
import sys
from decimal import Decimal
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

DEFAULT_SOURCE = Path(__file__).resolve().parents[1] / '.data' / 'table.json'


def to_dynamo(value):
    """DynamoDB não aceita float; o JSON local tem floats em qualquer número."""
    if isinstance(value, float):
        return Decimal(str(value))
    if isinstance(value, list):
        return [to_dynamo(v) for v in value]
    if isinstance(value, dict):
        return {k: to_dynamo(v) for k, v in value.items()}
    return value


def load(source: Path) -> list[dict]:
    if not source.is_file():
        sys.exit(f'Arquivo não encontrado: {source}')
    return list(json.loads(source.read_text(encoding='utf-8')).values())


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument('--apply', action='store_true', help='grava de verdade (sem isso, só mostra)')
    parser.add_argument('--overwrite', action='store_true', help='sobrescreve itens que já existem na tabela')
    parser.add_argument('--include-users', action='store_true', help='copia também a conta admin local')
    parser.add_argument('--source', type=Path, default=DEFAULT_SOURCE)
    parser.add_argument('--table', default='yupara-content')
    parser.add_argument('--region', default='us-east-1')
    args = parser.parse_args()

    items = load(args.source)

    # Estado efêmero de autenticação, não conteúdo: os contadores de tentativa
    # de login do ambiente local não têm sentido em produção e podem bloquear
    # um acesso legítimo.
    before = len(items)
    items = [item for item in items if item.get('gsi1pk') != 'RATELIMIT']
    skipped_ratelimit = before - len(items)

    skipped_users = 0
    if not args.include_users:
        before = len(items)
        items = [item for item in items if item.get('gsi1pk') != 'USER']
        skipped_users = before - len(items)

    import boto3

    table = boto3.resource('dynamodb', region_name=args.region).Table(args.table)

    # Ler antes de escrever: um import por cima de um site já editado pelo
    # painel apagaria o trabalho feito em produção sem aviso.
    existing = set()
    for item in items:
        key = {'pk': item['pk'], 'sk': item['sk']}
        if table.get_item(Key=key).get('Item'):
            existing.add((item['pk'], item['sk']))

    by_type: dict[str, int] = {}
    for item in items:
        by_type[item.get('gsi1pk', '?')] = by_type.get(item.get('gsi1pk', '?'), 0) + 1

    print(f'Origem:  {args.source}')
    print(f'Destino: tabela {args.table} em {args.region}')
    print(f'Itens:   {len(items)}')
    for entity, count in sorted(by_type.items()):
        print(f'  {entity:<15} {count}')
    if skipped_ratelimit:
        print(f'Ignorados: {skipped_ratelimit} registro(s) RATELIMIT (estado de login, não conteúdo).')
    if skipped_users:
        print(f'Ignorados: {skipped_users} usuário(s) — use --include-users para incluir.')
    if existing:
        print(f'Já existem no destino: {len(existing)}'
              + ('  (serão sobrescritos)' if args.overwrite else '  (serão pulados)'))

    to_write = [i for i in items if args.overwrite or (i['pk'], i['sk']) not in existing]
    print(f'A gravar: {len(to_write)}')

    if not args.apply:
        print('\nNada foi gravado. Rode de novo com --apply.')
        return

    with table.batch_writer() as batch:
        for item in to_write:
            batch.put_item(Item=to_dynamo(item))
    print(f'\nGravados {len(to_write)} itens.')


if __name__ == '__main__':
    main()
