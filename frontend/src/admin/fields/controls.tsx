import type { ReactNode } from 'react';

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="field">
      <span className="field-label">{label}</span>
      {hint && <span className="field-hint">{hint}</span>}
      {children}
    </label>
  );
}

export function TextInput({
  value,
  onChange,
  placeholder,
  type = 'text',
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  type?: string;
}) {
  return <input className="control" type={type} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />;
}

export function TextArea({
  value,
  onChange,
  rows = 3,
  placeholder,
}: {
  value: string;
  onChange: (value: string) => void;
  rows?: number;
  placeholder?: string;
}) {
  return <textarea className="control" rows={rows} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />;
}

export function NumberInput({ value, onChange, min, max }: { value: number; onChange: (value: number) => void; min?: number; max?: number }) {
  return <input className="control" type="number" value={value} min={min} max={max} onChange={(e) => onChange(Number(e.target.value))} />;
}

/** Replaces the old draft/published <select> with something you can read at a glance. */
export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (checked: boolean) => void; label: string }) {
  return (
    <label className="toggle">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span className="toggle-track" aria-hidden="true"><span className="toggle-thumb" /></span>
      <span>{label}</span>
    </label>
  );
}

const POSITIONS = [
  ['center', 'Centro'],
  ['top', 'Topo'],
  ['bottom', 'Base'],
  ['left', 'Esquerda'],
  ['right', 'Direita'],
  ['top left', 'Topo esquerda'],
  ['top right', 'Topo direita'],
  ['bottom left', 'Base esquerda'],
  ['bottom right', 'Base direita'],
];

/** Which part of a photo survives a crop. */
export function PositionSelect({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return (
    <select className="control" value={value} onChange={(e) => onChange(e.target.value)}>
      {POSITIONS.map(([option, label]) => (
        <option key={option} value={option}>{label}</option>
      ))}
    </select>
  );
}

export function Button({
  children,
  onClick,
  variant = 'ghost',
  type = 'button',
  disabled,
  title,
}: {
  children: ReactNode;
  onClick?: () => void;
  variant?: 'primary' | 'ghost' | 'danger';
  type?: 'button' | 'submit';
  disabled?: boolean;
  title?: string;
}) {
  return (
    <button type={type} className={`admin-button admin-button-${variant}`} onClick={onClick} disabled={disabled} title={title}>
      {children}
    </button>
  );
}
