"""Generic single-table CRUD helpers on top of DynamoDB.

Item shape: pk = "<TYPE>#<id>", sk = "<TYPE>", gsi1pk = "<TYPE>", gsi1sk = id.
This lets us fetch a single item by id, or list every item of a type via the
`gsi1` index without a table scan.
"""
from __future__ import annotations

from typing import Any, Optional


def _key(entity_type: str, item_id: str) -> dict[str, str]:
    return {'pk': f'{entity_type}#{item_id}', 'sk': entity_type}


def list_items(table, entity_type: str) -> list[dict[str, Any]]:
    response = table.query(
        IndexName='gsi1',
        KeyConditionExpression='gsi1pk = :type',
        ExpressionAttributeValues={':type': entity_type},
    )
    return [_strip_keys(item) for item in response.get('Items', [])]


def get_item(table, entity_type: str, item_id: str) -> Optional[dict[str, Any]]:
    response = table.get_item(Key=_key(entity_type, item_id))
    item = response.get('Item')
    return _strip_keys(item) if item else None


def put_item(table, entity_type: str, item_id: str, data: dict[str, Any]) -> dict[str, Any]:
    item = {
        **data,
        'pk': f'{entity_type}#{item_id}',
        'sk': entity_type,
        'gsi1pk': entity_type,
        'gsi1sk': item_id,
    }
    table.put_item(Item=item)
    return _strip_keys(item)


def delete_item(table, entity_type: str, item_id: str) -> None:
    table.delete_item(Key=_key(entity_type, item_id))


def _strip_keys(item: dict[str, Any]) -> dict[str, Any]:
    return {k: v for k, v in item.items() if k not in ('pk', 'sk', 'gsi1pk', 'gsi1sk')}
