import type { ReactNode } from 'react';
import { Button, Toggle } from '../fields';
import { useReorder } from '../fields';

type Item = { id: string; status: 'draft' | 'published' };

/**
 * List + form for the four content types.
 *
 * Order comes from dragging the list, not from a "sort_order" number field,
 * and the publish state is a switch instead of a dropdown.
 */
export function CollectionEditor<T extends Item>({
  title,
  addLabel,
  items,
  onChange,
  createItem,
  titleOf,
  subtitleOf,
  selectedId,
  onSelect,
  renderForm,
}: {
  title: string;
  addLabel: string;
  items: T[];
  onChange: (items: T[]) => void;
  createItem: () => T;
  titleOf: (item: T) => string;
  subtitleOf?: (item: T) => string;
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  renderForm: (item: T, patch: (changes: Partial<T>) => void) => ReactNode;
}) {
  const { handlers, moveBy } = useReorder(items, onChange);
  const selected = items.find((item) => item.id === selectedId) ?? null;

  function patch(id: string, changes: Partial<T>) {
    onChange(items.map((item) => (item.id === id ? { ...item, ...changes } : item)));
  }

  function add() {
    const item = createItem();
    onChange([...items, item]);
    onSelect(item.id);
  }

  function remove(id: string) {
    onChange(items.filter((item) => item.id !== id));
    if (selectedId === id) onSelect(null);
  }

  return (
    <div className="collection">
      <div className="collection-head">
        <h2>{title}</h2>
        <Button variant="primary" onClick={add}>{addLabel}</Button>
      </div>

      <ul className="collection-list">
        {items.map((item, index) => (
          <li
            key={item.id}
            className={`collection-item ${item.id === selectedId ? 'is-selected' : ''}`}
            {...handlers(index)}
          >
            <button type="button" className="collection-open" onClick={() => onSelect(item.id === selectedId ? null : item.id)}>
              <strong>{titleOf(item) || 'Sem título'}</strong>
              {subtitleOf && <small>{subtitleOf(item)}</small>}
              {item.status === 'draft' && <span className="badge">rascunho</span>}
            </button>
            <div className="collection-actions">
              <Button onClick={() => moveBy(index, -1)} title="Mover para cima">↑</Button>
              <Button onClick={() => moveBy(index, 1)} title="Mover para baixo">↓</Button>
              <Button variant="danger" onClick={() => remove(item.id)} title="Excluir">✕</Button>
            </div>
          </li>
        ))}
        {!items.length && <li className="collection-empty">Nada aqui ainda.</li>}
      </ul>

      {selected && (
        <div className="editor-form">
          <div className="editor-form-head">
            <h3>{titleOf(selected) || 'Novo'}</h3>
            <Toggle
              checked={selected.status === 'published'}
              onChange={(checked) => patch(selected.id, { status: checked ? 'published' : 'draft' } as Partial<T>)}
              label="Publicado"
            />
          </div>
          {renderForm(selected, (changes) => patch(selected.id, changes))}
        </div>
      )}
    </div>
  );
}
