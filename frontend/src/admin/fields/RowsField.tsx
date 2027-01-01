import type { Attribute, ChecklistItem } from '../../api';
import { Button, TextInput } from './controls';
import { useReorder } from './use-reorder';

/**
 * Replaces the old `"Chave: Valor"`-per-line textarea with two real inputs,
 * so nobody has to remember a syntax to fill in a form.
 */
export function AttributesField({
  items,
  onChange,
  label,
}: {
  items: Attribute[];
  onChange: (items: Attribute[]) => void;
  label: string;
}) {
  const { handlers, moveBy } = useReorder(items, onChange);

  return (
    <div className="rows-field">
      <span className="field-label">{label}</span>
      <ul className="rows">
        {items.map((item, index) => (
          <li key={index} className="row" {...handlers(index)}>
            <TextInput
              value={item.key}
              onChange={(key) => onChange(items.map((entry, position) => (position === index ? { ...entry, key } : entry)))}
              placeholder="Duração"
            />
            <TextInput
              value={item.value}
              onChange={(value) => onChange(items.map((entry, position) => (position === index ? { ...entry, value } : entry)))}
              placeholder="1 dia"
            />
            <Button onClick={() => moveBy(index, -1)} title="Mover para cima">↑</Button>
            <Button onClick={() => moveBy(index, 1)} title="Mover para baixo">↓</Button>
            <Button variant="danger" onClick={() => onChange(items.filter((_, position) => position !== index))} title="Remover">✕</Button>
          </li>
        ))}
      </ul>
      <Button onClick={() => onChange([...items, { key: '', value: '' }])}>+ Adicionar linha</Button>
    </div>
  );
}

/**
 * Replaces the `!` prefix convention: an item that is not included is simply
 * an unchecked checkbox.
 */
export function ChecklistField({
  items,
  onChange,
  label,
  hint,
}: {
  items: ChecklistItem[];
  onChange: (items: ChecklistItem[]) => void;
  label: string;
  hint?: string;
}) {
  const { handlers, moveBy } = useReorder(items, onChange);

  return (
    <div className="rows-field">
      <span className="field-label">{label}</span>
      {hint && <span className="field-hint">{hint}</span>}
      <ul className="rows">
        {items.map((item, index) => (
          <li key={index} className="row" {...handlers(index)}>
            <label className="row-check">
              <input
                type="checkbox"
                checked={item.checked}
                onChange={(event) =>
                  onChange(items.map((entry, position) => (position === index ? { ...entry, checked: event.target.checked } : entry)))
                }
              />
              <span className="sr-only">Incluso</span>
            </label>
            <TextInput
              value={item.label}
              onChange={(value) => onChange(items.map((entry, position) => (position === index ? { ...entry, label: value } : entry)))}
              placeholder="Guia local"
            />
            <Button onClick={() => moveBy(index, -1)} title="Mover para cima">↑</Button>
            <Button onClick={() => moveBy(index, 1)} title="Mover para baixo">↓</Button>
            <Button variant="danger" onClick={() => onChange(items.filter((_, position) => position !== index))} title="Remover">✕</Button>
          </li>
        ))}
      </ul>
      <Button onClick={() => onChange([...items, { label: '', checked: true }])}>+ Adicionar item</Button>
    </div>
  );
}
