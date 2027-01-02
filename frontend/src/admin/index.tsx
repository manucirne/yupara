import { useEffect, useState } from 'react';
import { auth, isLoggedIn } from '../api';
import type { CurrentUser, SiteContent } from '../api';
import { ForcePasswordChange, LoginForm, ReauthDialog } from './auth';
import { useDraft } from './draft';
import { Button } from './fields';
import { LivePreview } from './preview';
import {
  AccountSection,
  GalleriesSection,
  ImagesSection,
  LodgingsSection,
  PeopleSection,
  RequestsSection,
  SettingsSection,
  TextsSection,
  ToursSection,
} from './sections';

type SectionId = 'pedidos' | 'passeios' | 'hospedagens' | 'pessoas' | 'galerias' | 'textos' | 'imagens' | 'marca' | 'conta';

const SECTIONS: { id: SectionId; label: string }[] = [
  { id: 'pedidos', label: 'Pedidos' },
  { id: 'passeios', label: 'Passeios' },
  { id: 'hospedagens', label: 'Hospedagens' },
  { id: 'pessoas', label: 'Pessoas' },
  { id: 'galerias', label: 'Galerias' },
  { id: 'textos', label: 'Textos' },
  { id: 'imagens', label: 'Imagens' },
  { id: 'marca', label: 'Marca e menu' },
  { id: 'conta', label: 'Conta' },
];

export function AdminPanel() {
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    if (!isLoggedIn()) {
      setChecking(false);
      return;
    }
    auth
      .me()
      .then(setUser)
      .catch(() => setUser(null))
      .finally(() => setChecking(false));
  }, []);

  if (checking) return <div className="auth-screen"><p>Carregando…</p></div>;

  if (!user) {
    return (
      <LoginForm
        onLogin={async () => {
          setUser(await auth.me());
        }}
      />
    );
  }

  if (user.must_change_password) {
    return <ForcePasswordChange email={user.email} onDone={() => setUser({ ...user, must_change_password: false })} />;
  }

  return <AdminApp user={user} onLogout={() => setUser(null)} />;
}

function AdminApp({ user, onLogout }: { user: CurrentUser; onLogout: () => void }) {
  const { draft, dirty, saving, error, authExpired, setAuthExpired, update, discard, save } = useDraft();
  const [section, setSection] = useState<SectionId>('passeios');
  const [selected, setSelected] = useState<string | null>(null);

  // Warn before losing unsaved edits.
  useEffect(() => {
    if (!dirty) return;
    const handler = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [dirty]);

  if (!draft) {
    return <div className="auth-screen"><p>{error ?? 'Carregando o conteúdo…'}</p></div>;
  }

  const patch = (changes: Partial<SiteContent>) => update((current) => ({ ...current, ...changes }));
  const pick = (id: string | null) => setSelected(id);
  const go = (next: SectionId) => {
    setSection(next);
    setSelected(null);
  };

  // `save` rejects on failure; the draft stays in state either way, so a
  // lapsed session shows the re-login dialog instead of losing the edits.
  const trySave = () => {
    void save().catch(() => undefined);
  };

  return (
    <div className="admin">
      {authExpired && (
        <ReauthDialog
          email={user.email}
          onDone={() => {
            setAuthExpired(false);
            trySave();
          }}
          onCancel={() => setAuthExpired(false)}
        />
      )}

      <header className="admin-bar">
        <strong>Yuparã · admin</strong>
        <div className="admin-bar-actions">
          {dirty && <span className="admin-dirty">Alterações não salvas</span>}
          {dirty && <Button onClick={discard}>Descartar</Button>}
          <Button variant="primary" onClick={trySave} disabled={!dirty || saving}>
            {saving ? 'Salvando…' : 'Salvar'}
          </Button>
          <Button
            onClick={async () => {
              await auth.logout();
              onLogout();
            }}
          >
            Sair
          </Button>
        </div>
      </header>

      {error && <p className="notice notice-error admin-error">{error}</p>}

      <div className="admin-body">
        <nav className="admin-nav" aria-label="Seções do admin">
          {SECTIONS.map((entry) => (
            <button
              type="button"
              key={entry.id}
              className={entry.id === section ? 'is-active' : ''}
              aria-current={entry.id === section ? 'true' : undefined}
              onClick={() => go(entry.id)}
            >
              {entry.label}
            </button>
          ))}
        </nav>

        <div className="admin-editor">
          {section === 'passeios' && (
            <ToursSection items={draft.tours} onChange={(tours) => patch({ tours })} selectedId={selected} onSelect={pick} />
          )}
          {section === 'hospedagens' && (
            <LodgingsSection items={draft.lodgings} onChange={(lodgings) => patch({ lodgings })} selectedId={selected} onSelect={pick} />
          )}
          {section === 'pessoas' && (
            <PeopleSection items={draft.people} onChange={(people) => patch({ people })} selectedId={selected} onSelect={pick} />
          )}
          {section === 'galerias' && (
            <GalleriesSection items={draft.galleries} onChange={(galleries) => patch({ galleries })} selectedId={selected} onSelect={pick} />
          )}
          {section === 'textos' && (
            <TextsSection blocks={draft.content_blocks} onChange={(content_blocks) => patch({ content_blocks })} />
          )}
          {section === 'imagens' && (
            <ImagesSection images={draft.site_images} onChange={(site_images) => patch({ site_images })} />
          )}
          {section === 'marca' && (
            <SettingsSection settings={draft.site_settings} onChange={(site_settings) => patch({ site_settings })} />
          )}
          {section === 'conta' && <AccountSection email={user.email} />}
          {section === 'pedidos' && <RequestsSection />}
        </div>

        <LivePreview content={draft} path={previewPath(section, selected, draft)} />
      </div>
    </div>
  );
}

/** Which page the preview should be showing for what is being edited. */
function previewPath(section: SectionId, selectedId: string | null, draft: SiteContent): string {
  if (section === 'passeios') {
    const tour = draft.tours.find((item) => item.id === selectedId);
    return tour?.slug ? `/passeios/${tour.slug}` : '/passeios';
  }
  if (section === 'hospedagens') {
    const lodging = draft.lodgings.find((item) => item.id === selectedId);
    return lodging?.slug ? `/hospedagens/${lodging.slug}` : '/hospedagens';
  }
  if (section === 'galerias') {
    const gallery = draft.galleries.find((item) => item.id === selectedId);
    return gallery?.slug ? `/galeria/${gallery.slug}` : '/';
  }
  if (section === 'pessoas') return '/quem-somos';
  return '/';
}
