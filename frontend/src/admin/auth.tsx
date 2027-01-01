import { useState, type FormEvent } from 'react';
import { auth } from '../api';
import { Button, Field, TextInput } from './fields';

export function LoginForm({ onLogin }: { onLogin: (mustChange: boolean) => void }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const result = await auth.login(email, password);
      onLogin(result.must_change_password);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível entrar.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-screen">
      <form className="auth-card" onSubmit={submit}>
        <h1>Entrar no admin</h1>
        <Field label="E-mail"><TextInput type="email" value={email} onChange={setEmail} /></Field>
        <Field label="Senha"><TextInput type="password" value={password} onChange={setPassword} /></Field>
        {error && <p className="notice notice-error">{error}</p>}
        <Button type="submit" variant="primary" disabled={busy || !email || !password}>
          {busy ? 'Entrando…' : 'Entrar'}
        </Button>
      </form>
    </div>
  );
}

/** Shown right after a first sign-in with the generated password. */
export function ForcePasswordChange({ email, onDone }: { email: string; onDone: () => void }) {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await auth.changePassword(current, next);
      onDone();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível alterar a senha.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-screen">
      <form className="auth-card" onSubmit={submit}>
        <h1>Defina sua senha</h1>
        <p className="field-hint">
          A conta <strong>{email}</strong> ainda usa a senha temporária gerada na instalação.
        </p>
        <Field label="Senha temporária"><TextInput type="password" value={current} onChange={setCurrent} /></Field>
        <Field label="Nova senha" hint="Pelo menos 12 caracteres."><TextInput type="password" value={next} onChange={setNext} /></Field>
        {error && <p className="notice notice-error">{error}</p>}
        <Button type="submit" variant="primary" disabled={busy || !current || !next}>
          {busy ? 'Salvando…' : 'Salvar e continuar'}
        </Button>
      </form>
    </div>
  );
}

/**
 * Shown when a save is refused because the session lapsed.
 *
 * It sits on top of the editor rather than replacing it, so the unsaved draft
 * survives: sign in again and the save is retried from where it stopped.
 */
export function ReauthDialog({ email, onDone, onCancel }: { email: string; onDone: () => void; onCancel: () => void }) {
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await auth.login(email, password);
      onDone();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível entrar.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Sessão expirada">
      <form className="auth-card" onSubmit={submit}>
        <h1>Sua sessão expirou</h1>
        <p className="field-hint">
          Suas alterações <strong>não foram perdidas</strong>. Entre de novo como <strong>{email}</strong> e
          elas serão salvas.
        </p>
        <Field label="Senha"><TextInput type="password" value={password} onChange={setPassword} /></Field>
        {error && <p className="notice notice-error">{error}</p>}
        <div className="modal-actions">
          <Button type="submit" variant="primary" disabled={busy || !password}>
            {busy ? 'Entrando…' : 'Entrar e salvar'}
          </Button>
          <Button onClick={onCancel}>Continuar editando</Button>
        </div>
      </form>
    </div>
  );
}
