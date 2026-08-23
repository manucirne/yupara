import { useEffect, useState } from 'react';
import type { CSSProperties, FormEvent } from 'react';
import {
  clearToken,
  createLodging,
  createPerson,
  createProduct,
  deleteLodging,
  deletePerson,
  deleteProduct,
  getOverview,
  getToken,
  login,
  saveContentBlock,
  saveSiteImage,
  saveTheme,
  updateLodging,
  updatePerson,
  updateProduct,
  uploadImage,
} from './api';
import type { AdminLodging, AdminOverview, AdminPerson, AdminProduct, Attribute, ChecklistItem, ContentBlock, SiteImage, ThemeColors } from './api';

const card: CSSProperties = { background: '#fff', borderRadius: 16, padding: 20, border: '1px solid #e7ece9' };
const input: CSSProperties = { width: '100%', padding: '8px 10px', borderRadius: 8, border: '1px solid #d7ddda', marginBottom: 10 };
const button: CSSProperties = { padding: '8px 16px', borderRadius: 8, border: 'none', background: '#2F5B4F', color: '#fff', cursor: 'pointer' };
const dangerButton: CSSProperties = { ...button, background: '#a4392f' };
const ghostButton: CSSProperties = { ...button, background: 'transparent', color: '#2F5B4F', border: '1px solid #2F5B4F' };

const POSITION_OPTIONS: { value: string; label: string }[] = [
  { value: 'center', label: 'Centro' },
  { value: 'top', label: 'Topo' },
  { value: 'bottom', label: 'Base' },
  { value: 'left', label: 'Esquerda' },
  { value: 'right', label: 'Direita' },
  { value: 'top left', label: 'Topo esquerda' },
  { value: 'top right', label: 'Topo direita' },
  { value: 'bottom left', label: 'Base esquerda' },
  { value: 'bottom right', label: 'Base direita' },
];

function PositionSelect({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return (
    <select style={input} value={value} onChange={(e) => onChange(e.target.value)}>
      {POSITION_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
    </select>
  );
}

// "Chave: Valor" por linha
function parseAttributes(text: string): Attribute[] {
  return text.split('\n').map((line) => line.split(':')).filter(([key]) => key?.trim()).map(([key, ...rest]) => ({ key: key.trim(), value: rest.join(':').trim() }));
}

function formatAttributes(attributes: Attribute[]): string {
  return attributes.map((a) => `${a.key}: ${a.value}`).join('\n');
}

// item por linha; prefixe com "!" para marcar como não incluso/checado
function parseChecklist(text: string): ChecklistItem[] {
  return text.split('\n').map((line) => line.trim()).filter(Boolean).map((line) => (line.startsWith('!') ? { label: line.slice(1).trim(), checked: false } : { label: line, checked: true }));
}

function formatChecklist(items: ChecklistItem[]): string {
  return items.map((i) => (i.checked ? i.label : `!${i.label}`)).join('\n');
}

function ImageUploadField({ value, onChange, category, position }: { value: string; onChange: (url: string) => void; category: string; position?: string }) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleFile(file: File | undefined) {
    if (!file) return;
    setUploading(true);
    setError(null);
    try {
      const url = await uploadImage(file, category);
      onChange(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao enviar imagem.');
    } finally {
      setUploading(false);
    }
  }

  return (
    <div style={{ marginBottom: 10 }}>
      {value && <img src={value} alt="" style={{ display: 'block', maxWidth: 160, maxHeight: 120, objectFit: 'cover', objectPosition: position ?? 'center', borderRadius: 8, marginBottom: 8, border: '1px solid #e7ece9' }} />}
      <input type="file" accept="image/*" onChange={(e) => handleFile(e.target.files?.[0])} disabled={uploading} />
      {uploading && <p style={{ margin: '4px 0 0', fontSize: 13 }}>Enviando...</p>}
      {error && <p style={{ color: '#a4392f', margin: '4px 0 0', fontSize: 13 }}>{error}</p>}
    </div>
  );
}

// Lista de imagens (uma URL por linha) com upload que adiciona uma nova linha
function ImageListField({ value, onChange, category }: { value: string; onChange: (text: string) => void; category: string }) {
  const urls = value.split('\n').map((s) => s.trim()).filter(Boolean);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleFile(file: File | undefined) {
    if (!file) return;
    setUploading(true);
    setError(null);
    try {
      const url = await uploadImage(file, category);
      onChange([...urls, url].join('\n'));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao enviar imagem.');
    } finally {
      setUploading(false);
    }
  }

  return (
    <div style={{ marginBottom: 10 }}>
      {urls.length > 0 && (
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 8 }}>
          {urls.map((url) => <img key={url} src={url} alt="" style={{ width: 72, height: 56, objectFit: 'cover', borderRadius: 6, border: '1px solid #e7ece9' }} />)}
        </div>
      )}
      <textarea style={{ ...input, minHeight: 60 }} value={value} onChange={(e) => onChange(e.target.value)} placeholder="Uma URL por linha" />
      <input type="file" accept="image/*" onChange={(e) => handleFile(e.target.files?.[0])} disabled={uploading} />
      {uploading && <p style={{ margin: '4px 0 0', fontSize: 13 }}>Enviando...</p>}
      {error && <p style={{ color: '#a4392f', margin: '4px 0 0', fontSize: 13 }}>{error}</p>}
    </div>
  );
}

function LoginForm({ onLogin }: { onLogin: () => void }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await login(email, password);
      onLogin();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível entrar.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ maxWidth: 380, margin: '80px auto', padding: 24, color: '#17352f' }}>
      <div style={card}>
        <h1 style={{ marginTop: 0, fontSize: 24 }}>Entrar no admin</h1>
        <form onSubmit={handleSubmit}>
          <label>E-mail</label>
          <input style={input} type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          <label>Senha</label>
          <input style={input} type="password" required value={password} onChange={(e) => setPassword(e.target.value)} />
          {error && <p style={{ color: '#a4392f' }}>{error}</p>}
          <button style={button} type="submit" disabled={loading}>{loading ? 'Entrando...' : 'Entrar'}</button>
        </form>
      </div>
    </div>
  );
}

function ProductForm({ product, onSaved, onCancel }: { product: AdminProduct | null; onSaved: () => void; onCancel: () => void }) {
  const [form, setForm] = useState({
    slug: product?.slug ?? '',
    route: product?.route ?? '',
    title: product?.title ?? '',
    category: product?.category ?? '',
    description: product?.description ?? '',
    images: product?.images.join('\n') ?? '',
    attributes: formatAttributes(product?.attributes ?? []),
    includes: formatChecklist(product?.includes ?? []),
    excludes: formatChecklist(product?.excludes ?? []),
    featured: product?.featured ?? false,
    sort_order: product?.sort_order ?? 1,
    status: product?.status ?? 'draft',
  });
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    const payload = {
      slug: form.slug,
      route: form.route,
      title: form.title,
      category: form.category,
      description: form.description,
      images: form.images.split('\n').map((s) => s.trim()).filter(Boolean),
      attributes: parseAttributes(form.attributes),
      includes: parseChecklist(form.includes),
      excludes: parseChecklist(form.excludes),
      featured: form.featured,
      sort_order: Number(form.sort_order),
      status: form.status as 'draft' | 'published',
    };
    try {
      if (product) await updateProduct(product.id, payload);
      else await createProduct(payload);
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar.');
    }
  }

  return (
    <form onSubmit={handleSubmit} style={{ border: '1px solid #edf0ee', borderRadius: 12, padding: 18, marginBottom: 16 }}>
      <label>Título</label>
      <input style={input} required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
      <label>Slug</label>
      <input style={input} required value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} />
      <label>Rota</label>
      <input style={input} required value={form.route} onChange={(e) => setForm({ ...form, route: e.target.value })} />
      <label>Categoria</label>
      <input style={input} required value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} />
      <label>Descrição</label>
      <textarea style={{ ...input, minHeight: 70 }} required value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
      <label>Imagens</label>
      <ImageListField value={form.images} category="produtos" onChange={(text) => setForm({ ...form, images: text })} />
      <label>Atributos (um por linha, formato "Chave: Valor")</label>
      <textarea style={{ ...input, minHeight: 60 }} value={form.attributes} onChange={(e) => setForm({ ...form, attributes: e.target.value })} />
      <label>Inclui (um item por linha)</label>
      <textarea style={{ ...input, minHeight: 60 }} value={form.includes} onChange={(e) => setForm({ ...form, includes: e.target.value })} />
      <label>Não inclui (um item por linha, prefixe com ! para marcar como não incluso)</label>
      <textarea style={{ ...input, minHeight: 60 }} value={form.excludes} onChange={(e) => setForm({ ...form, excludes: e.target.value })} />
      <label style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 10 }}>
        <input type="checkbox" checked={form.featured} onChange={(e) => setForm({ ...form, featured: e.target.checked })} />
        Destaque
      </label>
      <label>Ordem</label>
      <input style={input} type="number" value={form.sort_order} onChange={(e) => setForm({ ...form, sort_order: Number(e.target.value) })} />
      <label>Status</label>
      <select style={input} value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as 'draft' | 'published' })}>
        <option value="draft">Rascunho</option>
        <option value="published">Publicado</option>
      </select>
      {error && <p style={{ color: '#a4392f' }}>{error}</p>}
      <div style={{ display: 'flex', gap: 10 }}>
        <button style={button} type="submit">Salvar</button>
        <button style={ghostButton} type="button" onClick={onCancel}>Cancelar</button>
      </div>
    </form>
  );
}

function ProductsTab({ products, onChange }: { products: AdminProduct[]; onChange: () => void }) {
  const [editing, setEditing] = useState<AdminProduct | null | undefined>(undefined);

  return (
    <div style={card}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h2>Produtos</h2>
        {editing === undefined && <button style={button} onClick={() => setEditing(null)}>Novo produto</button>}
      </div>
      {editing !== undefined && (
        <ProductForm
          product={editing}
          onCancel={() => setEditing(undefined)}
          onSaved={() => { setEditing(undefined); onChange(); }}
        />
      )}
      {products.map((product) => (
        <div key={product.id} style={{ border: '1px solid #edf0ee', borderRadius: 12, padding: 18, marginBottom: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <h3 style={{ margin: '0 0 8px' }}>{product.title} {product.status === 'draft' && <small>(rascunho)</small>}</h3>
            <div style={{ display: 'flex', gap: 8 }}>
              <button style={ghostButton} onClick={() => setEditing(product)}>Editar</button>
              <button style={dangerButton} onClick={async () => { await deleteProduct(product.id); onChange(); }}>Excluir</button>
            </div>
          </div>
          <p style={{ margin: 0 }}>{product.description}</p>
        </div>
      ))}
    </div>
  );
}

function PersonForm({ person, onSaved, onCancel }: { person: AdminPerson | null; onSaved: () => void; onCancel: () => void }) {
  const [form, setForm] = useState({
    name: person?.name ?? '',
    role: person?.role ?? '',
    photo: person?.photo ?? '',
    photo_position: person?.photo_position ?? 'center',
    bio: person?.bio ?? '',
    sort_order: person?.sort_order ?? 1,
    status: person?.status ?? 'draft',
  });
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    const payload = { ...form, sort_order: Number(form.sort_order), status: form.status as 'draft' | 'published' };
    try {
      if (person) await updatePerson(person.id, payload);
      else await createPerson(payload);
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar.');
    }
  }

  return (
    <form onSubmit={handleSubmit} style={{ border: '1px solid #edf0ee', borderRadius: 12, padding: 18, marginBottom: 16 }}>
      <label>Nome</label>
      <input style={input} required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
      <label>Papel</label>
      <input style={input} required value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} />
      <label>Foto</label>
      <ImageUploadField value={form.photo} category="pessoas" position={form.photo_position} onChange={(url) => setForm({ ...form, photo: url })} />
      <label>Posição da foto (o que aparece no recorte circular)</label>
      <PositionSelect value={form.photo_position} onChange={(value) => setForm({ ...form, photo_position: value })} />
      <label>Biografia</label>
      <textarea style={{ ...input, minHeight: 70 }} required value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} />
      <label>Status</label>
      <select style={input} value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as 'draft' | 'published' })}>
        <option value="draft">Rascunho</option>
        <option value="published">Publicado</option>
      </select>
      {error && <p style={{ color: '#a4392f' }}>{error}</p>}
      <div style={{ display: 'flex', gap: 10 }}>
        <button style={button} type="submit">Salvar</button>
        <button style={ghostButton} type="button" onClick={onCancel}>Cancelar</button>
      </div>
    </form>
  );
}

function PeopleTab({ people, onChange }: { people: AdminPerson[]; onChange: () => void }) {
  const [editing, setEditing] = useState<AdminPerson | null | undefined>(undefined);

  return (
    <div style={card}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h2>Pessoas</h2>
        {editing === undefined && <button style={button} onClick={() => setEditing(null)}>Nova pessoa</button>}
      </div>
      {editing !== undefined && (
        <PersonForm person={editing} onCancel={() => setEditing(undefined)} onSaved={() => { setEditing(undefined); onChange(); }} />
      )}
      {people.map((person) => (
        <div key={person.id} style={{ display: 'flex', gap: 14, alignItems: 'center', border: '1px solid #edf0ee', borderRadius: 12, padding: 14, marginBottom: 12 }}>
          <img src={person.photo} alt={person.name} style={{ width: 56, height: 56, borderRadius: '50%', objectFit: 'cover', objectPosition: person.photo_position, background: '#eef4f1' }} />
          <div style={{ flex: 1 }}>
            <h3 style={{ margin: '0 0 4px' }}>{person.name} {person.status === 'draft' && <small>(rascunho)</small>}</h3>
            <p style={{ margin: 0, color: '#5b7168' }}>{person.role}</p>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button style={ghostButton} onClick={() => setEditing(person)}>Editar</button>
            <button style={dangerButton} onClick={async () => { await deletePerson(person.id); onChange(); }}>Excluir</button>
          </div>
        </div>
      ))}
    </div>
  );
}

function LodgingForm({ lodging, onSaved, onCancel }: { lodging: AdminLodging | null; onSaved: () => void; onCancel: () => void }) {
  const [form, setForm] = useState({
    slug: lodging?.slug ?? '',
    route: lodging?.route ?? '',
    title: lodging?.title ?? '',
    description: lodging?.description ?? '',
    images: lodging?.images.join('\n') ?? '',
    attributes: formatAttributes(lodging?.attributes ?? []),
    amenities: formatChecklist(lodging?.amenities ?? []),
    sort_order: lodging?.sort_order ?? 1,
    status: lodging?.status ?? 'draft',
  });
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    const payload = {
      slug: form.slug,
      route: form.route,
      title: form.title,
      description: form.description,
      images: form.images.split('\n').map((s) => s.trim()).filter(Boolean),
      attributes: parseAttributes(form.attributes),
      amenities: parseChecklist(form.amenities),
      sort_order: Number(form.sort_order),
      status: form.status as 'draft' | 'published',
    };
    try {
      if (lodging) await updateLodging(lodging.id, payload);
      else await createLodging(payload);
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar.');
    }
  }

  return (
    <form onSubmit={handleSubmit} style={{ border: '1px solid #edf0ee', borderRadius: 12, padding: 18, marginBottom: 16 }}>
      <label>Título</label>
      <input style={input} required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
      <label>Slug</label>
      <input style={input} required value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} />
      <label>Rota</label>
      <input style={input} required value={form.route} onChange={(e) => setForm({ ...form, route: e.target.value })} />
      <label>Descrição</label>
      <textarea style={{ ...input, minHeight: 70 }} required value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
      <label>Imagens</label>
      <ImageListField value={form.images} category="hospedagens" onChange={(text) => setForm({ ...form, images: text })} />
      <label>Atributos (um por linha, formato "Chave: Valor")</label>
      <textarea style={{ ...input, minHeight: 60 }} value={form.attributes} onChange={(e) => setForm({ ...form, attributes: e.target.value })} />
      <label>Comodidades (uma por linha, prefixe com ! para marcar como indisponível)</label>
      <textarea style={{ ...input, minHeight: 60 }} value={form.amenities} onChange={(e) => setForm({ ...form, amenities: e.target.value })} />
      <label>Status</label>
      <select style={input} value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as 'draft' | 'published' })}>
        <option value="draft">Rascunho</option>
        <option value="published">Publicado</option>
      </select>
      {error && <p style={{ color: '#a4392f' }}>{error}</p>}
      <div style={{ display: 'flex', gap: 10 }}>
        <button style={button} type="submit">Salvar</button>
        <button style={ghostButton} type="button" onClick={onCancel}>Cancelar</button>
      </div>
    </form>
  );
}

function LodgingsTab({ lodgings, onChange }: { lodgings: AdminLodging[]; onChange: () => void }) {
  const [editing, setEditing] = useState<AdminLodging | null | undefined>(undefined);

  return (
    <div style={card}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h2>Hospedagens</h2>
        {editing === undefined && <button style={button} onClick={() => setEditing(null)}>Nova hospedagem</button>}
      </div>
      {editing !== undefined && (
        <LodgingForm lodging={editing} onCancel={() => setEditing(undefined)} onSaved={() => { setEditing(undefined); onChange(); }} />
      )}
      {lodgings.map((lodging) => (
        <div key={lodging.id} style={{ border: '1px solid #edf0ee', borderRadius: 12, padding: 18, marginBottom: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <h3 style={{ marginTop: 0 }}>{lodging.title} {lodging.status === 'draft' && <small>(rascunho)</small>}</h3>
            <div style={{ display: 'flex', gap: 8 }}>
              <button style={ghostButton} onClick={() => setEditing(lodging)}>Editar</button>
              <button style={dangerButton} onClick={async () => { await deleteLodging(lodging.id); onChange(); }}>Excluir</button>
            </div>
          </div>
          <p>{lodging.description}</p>
        </div>
      ))}
    </div>
  );
}

function ThemeTab({ theme, onChange }: { theme: ThemeColors; onChange: () => void }) {
  const [colors, setColors] = useState(theme);
  const [saving, setSaving] = useState(false);

  useEffect(() => setColors(theme), [theme]);

  async function handleSave() {
    setSaving(true);
    try {
      await saveTheme(colors);
      onChange();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div style={card}>
      <h2 style={{ marginTop: 0 }}>Tema do site</h2>
      <div style={{ display: 'grid', gap: 12, gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))' }}>
        {(Object.keys(colors) as (keyof ThemeColors)[]).map((key) => (
          <label key={key} style={{ display: 'grid', gap: 6 }}>
            {key}
            <input type="color" value={colors[key]} onChange={(e) => setColors({ ...colors, [key]: e.target.value })} />
          </label>
        ))}
      </div>
      <button style={{ ...button, marginTop: 16 }} onClick={handleSave} disabled={saving}>{saving ? 'Salvando...' : 'Salvar tema'}</button>
    </div>
  );
}

function ContentBlockRow({ block, onChange }: { block: ContentBlock; onChange: () => void }) {
  const [value, setValue] = useState(block.value);
  const [saving, setSaving] = useState(false);

  async function handleSave() {
    setSaving(true);
    try {
      await saveContentBlock(block.key, value);
      onChange();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div style={{ border: '1px solid #edf0ee', borderRadius: 12, padding: 14, marginBottom: 12 }}>
      <label style={{ fontWeight: 600 }}>{block.label}</label>
      <textarea style={{ ...input, minHeight: 50 }} value={value} onChange={(e) => setValue(e.target.value)} />
      <button style={ghostButton} onClick={handleSave} disabled={saving || value === block.value}>{saving ? 'Salvando...' : 'Salvar'}</button>
    </div>
  );
}

function ContentTab({ blocks, onChange }: { blocks: ContentBlock[]; onChange: () => void }) {
  const pages = Array.from(new Set(blocks.map((b) => b.page)));

  return (
    <div style={{ display: 'grid', gap: 20 }}>
      {pages.map((page) => (
        <div style={card} key={page}>
          <h2 style={{ marginTop: 0 }}>{page}</h2>
          {blocks.filter((b) => b.page === page).map((block) => (
            <ContentBlockRow block={block} onChange={onChange} key={block.key} />
          ))}
        </div>
      ))}
    </div>
  );
}

function SiteImageRow({ image, onChange }: { image: SiteImage; onChange: () => void }) {
  const [value, setValue] = useState(image.value);
  const [position, setPosition] = useState(image.position);
  const [saving, setSaving] = useState(false);

  async function persist(nextValue: string, nextPosition: string) {
    setSaving(true);
    try {
      await saveSiteImage(image.key, nextValue, nextPosition);
      onChange();
    } finally {
      setSaving(false);
    }
  }

  async function handleImageChange(url: string) {
    setValue(url);
    await persist(url, position);
  }

  async function handlePositionChange(nextPosition: string) {
    setPosition(nextPosition);
    await persist(value, nextPosition);
  }

  return (
    <div style={{ border: '1px solid #edf0ee', borderRadius: 12, padding: 14, marginBottom: 12 }}>
      <label style={{ fontWeight: 600 }}>{image.label}</label>
      <ImageUploadField value={value} category={image.key.replace('.', '-')} position={position} onChange={handleImageChange} />
      <label>Posição da imagem (o que fica em destaque no recorte)</label>
      <PositionSelect value={position} onChange={handlePositionChange} />
      {saving && <p style={{ fontSize: 13, margin: 0 }}>Salvando...</p>}
    </div>
  );
}

function ImagesTab({ images, onChange }: { images: SiteImage[]; onChange: () => void }) {
  const pages = Array.from(new Set(images.map((i) => i.page)));

  return (
    <div style={{ display: 'grid', gap: 20 }}>
      {pages.map((page) => (
        <div style={card} key={page}>
          <h2 style={{ marginTop: 0 }}>{page}</h2>
          {images.filter((i) => i.page === page).map((image) => (
            <SiteImageRow image={image} onChange={onChange} key={image.key} />
          ))}
        </div>
      ))}
    </div>
  );
}

function Dashboard({ overview, onLogout, onChange }: { overview: AdminOverview; onLogout: () => void; onChange: () => void }) {
  const [tab, setTab] = useState<'produtos' | 'pessoas' | 'hospedagens' | 'conteudo' | 'imagens' | 'tema'>('produtos');
  const tabs: { id: typeof tab; label: string }[] = [
    { id: 'produtos', label: 'Produtos' },
    { id: 'pessoas', label: 'Pessoas' },
    { id: 'hospedagens', label: 'Hospedagens' },
    { id: 'conteudo', label: 'Conteúdo' },
    { id: 'imagens', label: 'Imagens' },
    { id: 'tema', label: 'Tema' },
  ];

  return (
    <div style={{ maxWidth: 1200, margin: '0 auto', padding: '48px 20px 80px', color: '#17352f' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <h1 style={{ margin: 0, fontSize: 32 }}>Yuparã · admin</h1>
        <button style={ghostButton} onClick={onLogout}>Sair</button>
      </div>
      <div style={{ display: 'flex', gap: 10, marginBottom: 24 }}>
        {tabs.map((t) => (
          <button key={t.id} style={t.id === tab ? button : ghostButton} onClick={() => setTab(t.id)}>{t.label}</button>
        ))}
      </div>
      {tab === 'produtos' && <ProductsTab products={overview.products} onChange={onChange} />}
      {tab === 'pessoas' && <PeopleTab people={overview.people} onChange={onChange} />}
      {tab === 'hospedagens' && <LodgingsTab lodgings={overview.lodgings} onChange={onChange} />}
      {tab === 'conteudo' && <ContentTab blocks={overview.content_blocks} onChange={onChange} />}
      {tab === 'imagens' && <ImagesTab images={overview.site_images} onChange={onChange} />}
      {tab === 'tema' && <ThemeTab theme={overview.site_settings.theme.current} onChange={onChange} />}
    </div>
  );
}

export function AdminPanel() {
  const [authed, setAuthed] = useState(!!getToken());
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    try {
      const data = await getOverview();
      setOverview(data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar dados.');
      if (!getToken()) setAuthed(false);
    }
  }

  useEffect(() => {
    if (authed) load();
  }, [authed]);

  if (!authed) {
    return <LoginForm onLogin={() => setAuthed(true)} />;
  }

  if (error) {
    return <div style={{ maxWidth: 600, margin: '80px auto', padding: 24 }}><p style={{ color: '#a4392f' }}>{error}</p></div>;
  }

  if (!overview) {
    return <div style={{ maxWidth: 600, margin: '80px auto', padding: 24 }}><p>Carregando...</p></div>;
  }

  return (
    <Dashboard
      overview={overview}
      onChange={load}
      onLogout={() => { clearToken(); setAuthed(false); }}
    />
  );
}

