"""DynamoDB access.

Local development persists data in a JSON file next to this module (a tiny
stand-in for DynamoDB), so no AWS account, Docker or Java is required and data
survives server restarts / --reload. In AWS the Lambda talks to a real
DynamoDB table (see cloudformation/05-dynamodb.yaml) using the same code path.
"""
from __future__ import annotations

import json
import os
import threading
from pathlib import Path
from typing import Any

TABLE_NAME = os.environ.get('TABLE_NAME', 'yupara-content')
AWS_REGION = os.environ.get('AWS_REGION', 'sa-east-1')
USE_LOCAL_DYNAMODB = os.environ.get('USE_LOCAL_DYNAMODB', 'true').lower() == 'true'
LOCAL_DATA_FILE = Path(os.environ.get('LOCAL_DATA_FILE', str(Path(__file__).parent.parent / '.data' / 'table.json')))


class LocalJsonTable:
    """Minimal stand-in for a boto3 DynamoDB Table, backed by a JSON file on disk.

    Supports only the operations this app needs: get_item, put_item,
    delete_item and query against a single GSI (gsi1pk/gsi1sk).
    """

    def __init__(self, path: Path) -> None:
        self._path = path
        self._lock = threading.Lock()
        self._path.parent.mkdir(parents=True, exist_ok=True)
        if not self._path.exists():
            self._write({})

    def _read(self) -> dict[str, Any]:
        with self._path.open('r', encoding='utf-8') as f:
            return json.load(f)

    def _write(self, data: dict[str, Any]) -> None:
        with self._path.open('w', encoding='utf-8') as f:
            json.dump(data, f, ensure_ascii=False, indent=2)

    def get_item(self, Key: dict[str, str]) -> dict[str, Any]:
        with self._lock:
            data = self._read()
            item = data.get(f"{Key['pk']}|{Key['sk']}")
            return {'Item': item} if item else {}

    def put_item(self, Item: dict[str, Any]) -> dict[str, Any]:
        with self._lock:
            data = self._read()
            data[f"{Item['pk']}|{Item['sk']}"] = Item
            self._write(data)
            return {}

    def delete_item(self, Key: dict[str, str]) -> dict[str, Any]:
        with self._lock:
            data = self._read()
            data.pop(f"{Key['pk']}|{Key['sk']}", None)
            self._write(data)
            return {}

    def query(self, IndexName: str, KeyConditionExpression: str, ExpressionAttributeValues: dict[str, str]) -> dict[str, Any]:
        with self._lock:
            data = self._read()
        gsi1pk = ExpressionAttributeValues[':type']
        items = [item for item in data.values() if item.get('gsi1pk') == gsi1pk]
        return {'Items': items}


if USE_LOCAL_DYNAMODB:
    table = LocalJsonTable(LOCAL_DATA_FILE)
else:
    import boto3

    _dynamodb = boto3.resource('dynamodb', region_name=AWS_REGION)
    table = _dynamodb.Table(TABLE_NAME)

