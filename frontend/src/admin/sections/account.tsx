import { useState } from 'react';
import { auth } from '../../api';
import { Button, Field, TextInput } from '../fields';

export function AccountSection({ email, onChanged }: { email: string; onChanged?: () => void }) {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit() {
    setError(null);
    setMessage(null);
    if (next !== confirm) {
      setError('A confirmação não confere com a nova senha.');
      return;
    }
    setBusy(true);
    try {
      await auth.changePassword(current, next);
      setMessage('Senha alterada.');
      setCurrent('');
      setNext('');
      setConfirm('');
      onChanged?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível alterar a senha.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="collection">
      <div className="collection-head"><h2>Conta</h2></div>
      <section className="group">
        <p className="field-hint">Você está conectado como <strong>{email}</strong>.</p>
        <Field label="Senha atual"><TextInput type="password" value={current} onChange={setCurrent} /></Field>
        <Field label="Nova senha" hint="Pelo menos 12 caracteres."><TextInput type="password" value={next} onChange={setNext} /></Field>
        <Field label="Repita a nova senha"><TextInput type="password" value={confirm} onChange={setConfirm} /></Field>
        {error && <p className="notice notice-error">{error}</p>}
        {message && <p className="notice">{message}</p>}
        <Button variant="primary" onClick={submit} disabled={busy || !current || !next}>
          {busy ? 'Salvando…' : 'Alterar senha'}
        </Button>
      </section>
    </div>
  );
}
