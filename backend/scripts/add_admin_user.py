"""Adiciona pessoas da equipe como usuárias do admin (itens USER no DynamoDB).

Cada e-mail vira um item USER no mesmo formato que o `bootstrap()` do backend
cria, com uma senha temporária aleatória que é mostrada UMA vez aqui e precisa
ser trocada no primeiro acesso (`must_change_password`). Os e-mails são
guardados em minúsculas.

Quem já existe não é alterado, a menos que se passe `--reset-password`, que
gera uma nova senha temporária para essa pessoa.

Roda de `backend/`, com credenciais da AWS ativas:

    python scripts/add_admin_user.py ana@exemplo.com bia@exemplo.com          # mostra o que faria
    python scripts/add_admin_user.py ana@exemplo.com --apply                  # grava
    python scripts/add_admin_user.py ana@exemplo.com --apply --reset-password # nova senha
    python scripts/add_admin_user.py ana@exemplo.com --apply --local          # backend/.data/table.json
"""
from __future__ import annotations

import argparse
import os
import secrets
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

# app.security lê o segredo do JWT ao ser importado (via app.config) e, fora de
# dev, se recusa a subir sem ele. Este script só gera hash de senha, não emite
# tokens, então um valor falso basta e nenhum segredo real é necessário.
os.environ.setdefault('ADMIN_JWT_SECRET', 'nao-usado-pelo-add-admin-user')

from app.security import SCHEME, hash_password, now_stamp  # noqa: E402

DEFAULT_LOCAL_FILE = Path(__file__).resolve().parents[1] / '.data' / 'table.json'


def user_key(email: str) -> dict[str, str]:
    return {'pk': f'USER#{email}', 'sk': 'USER'}


def build_user_item(email: str, password: str) -> dict:
    return {
        'email': email,
        'password_hash': hash_password(password),
        'password_scheme': SCHEME,
        'password_changed_at': now_stamp(),
        'must_change_password': True,
        'pk': f'USER#{email}',
        'sk': 'USER',
        'gsi1pk': 'USER',
        'gsi1sk': email,
    }


def open_table(args):
    if args.local:
        from app.db import LocalJsonTable

        return LocalJsonTable(DEFAULT_LOCAL_FILE)
    import boto3

    return boto3.resource('dynamodb', region_name=args.region).Table(args.table)


def normalize(raw: list[str]) -> list[str]:
    emails: list[str] = []
    for value in raw:
        email = value.strip().lower()
        if '@' not in email or email.startswith('@') or email.endswith('@'):
            sys.exit(f'E-mail inválido: {value!r}')
        if email not in emails:
            emails.append(email)
    return emails


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument('emails', nargs='+', help='um ou mais e-mails')
    parser.add_argument('--apply', action='store_true', help='grava de verdade (sem isso, só mostra)')
    parser.add_argument('--reset-password', action='store_true', help='gera nova senha para quem já existe')
    parser.add_argument('--table', default='yupara-content')
    parser.add_argument('--region', default='us-east-1')
    parser.add_argument('--local', action='store_true', help=f'usa o arquivo local {DEFAULT_LOCAL_FILE}')
    args = parser.parse_args()

    emails = normalize(args.emails)
    table = open_table(args)
    target = str(DEFAULT_LOCAL_FILE) if args.local else f'{args.table} ({args.region})'
    print(f'Tabela: {target}')
    if not args.apply:
        print('Simulação: nada será gravado. Use --apply para gravar.')

    created: list[tuple[str, str]] = []
    for email in emails:
        exists = 'Item' in table.get_item(Key=user_key(email))
        if exists and not args.reset_password:
            print(f'  = {email}: já existe, não foi alterado (use --reset-password para nova senha)')
            continue
        action = 'senha redefinida' if exists else 'criado'
        if not args.apply:
            print(f'  ~ {email}: seria {action}')
            continue
        password = secrets.token_urlsafe(18)
        table.put_item(Item=build_user_item(email, password))
        print(f'  + {email}: {action}')
        created.append((email, password))

    if created:
        print('\nSenhas temporárias (anote agora; elas não serão mostradas de novo e')
        print('devem ser trocadas no primeiro acesso):')
        for email, password in created:
            print(f'  {email}  {password}')


if __name__ == '__main__':
    main()
