import { slugify } from '../../api';
import type { Gallery, Lodging, Person, Tour } from '../../api';
import { isNew, newId } from '../draft';
import { AttributesField, ChecklistField, Field, MediaField, MediaListField, TextArea, TextInput } from '../fields';
import { CollectionEditor } from './collection';

/**
 * Where this item's media lives.
 *
 * For a saved item it is the id — which is its first slug — so renaming keeps
 * the photos where they were uploaded. For an item still being created there
 * is no id yet, so the title's slug is used: that is the id the server is
 * about to assign, which is what puts a brand-new tour's photos straight into
 * a folder named after it. Empty while the item has no title, which is what
 * the media fields use to ask for one first.
 */
function folderFor(kind: string, item: { id: string }, title: string): string {
  const base = isNew(item.id) ? slugify(title) : item.id;
  return base ? `${kind}/${base}` : '';
}

type Props<T> = { items: T[]; onChange: (items: T[]) => void; selectedId: string | null; onSelect: (id: string | null) => void };

export function ToursSection({ items, onChange, selectedId, onSelect }: Props<Tour>) {
  return (
    <CollectionEditor
      title="Passeios"
      addLabel="+ Novo passeio"
      items={items}
      onChange={onChange}
      createItem={() => ({
        id: newId(), slug: '', route: '', title: '', category: '', description: '',
        media: [], attributes: [], includes: [], excludes: [],
        featured: false, sort_order: items.length + 1, status: 'draft',
      })}
      titleOf={(item) => item.title}
      subtitleOf={(item) => item.category}
      selectedId={selectedId}
      onSelect={onSelect}
      renderForm={(item, patch) => (
        <>
          <Field label="Título"><TextInput value={item.title} onChange={(title) => patch({ title })} /></Field>
          <Field label="Categoria" hint="Aparece como etiqueta no card."><TextInput value={item.category} onChange={(category) => patch({ category })} /></Field>
          <Field label="Descrição"><TextArea value={item.description} onChange={(description) => patch({ description })} rows={4} /></Field>
          <MediaListField label="Fotos e vídeos" items={item.media} onChange={(media) => patch({ media })} folder={folderFor('passeios', item, item.title)} />
          <AttributesField label="Informações" items={item.attributes} onChange={(attributes) => patch({ attributes })} />
          <ChecklistField label="Inclui" items={item.includes} onChange={(includes) => patch({ includes })} />
          <ChecklistField label="Não inclui" hint="Desmarque o que não está incluso." items={item.excludes} onChange={(excludes) => patch({ excludes })} />
          <label className="toggle">
            <input type="checkbox" checked={item.featured} onChange={(e) => patch({ featured: e.target.checked })} />
            <span className="toggle-track" aria-hidden="true"><span className="toggle-thumb" /></span>
            <span>Destaque (aparece primeiro no menu)</span>
          </label>
        </>
      )}
    />
  );
}

export function LodgingsSection({ items, onChange, selectedId, onSelect }: Props<Lodging>) {
  return (
    <CollectionEditor
      title="Hospedagens"
      addLabel="+ Nova hospedagem"
      items={items}
      onChange={onChange}
      createItem={() => ({
        id: newId(), slug: '', route: '', title: '', description: '',
        media: [], attributes: [], amenities: [], sort_order: items.length + 1, status: 'draft',
      })}
      titleOf={(item) => item.title}
      selectedId={selectedId}
      onSelect={onSelect}
      renderForm={(item, patch) => (
        <>
          <Field label="Título"><TextInput value={item.title} onChange={(title) => patch({ title })} /></Field>
          <Field label="Descrição"><TextArea value={item.description} onChange={(description) => patch({ description })} rows={4} /></Field>
          <MediaListField label="Fotos e vídeos" items={item.media} onChange={(media) => patch({ media })} folder={folderFor('hospedagens', item, item.title)} />
          <AttributesField label="Informações" items={item.attributes} onChange={(attributes) => patch({ attributes })} />
          <ChecklistField label="Comodidades" hint="Desmarque o que não está disponível." items={item.amenities} onChange={(amenities) => patch({ amenities })} />
        </>
      )}
    />
  );
}

export function PeopleSection({ items, onChange, selectedId, onSelect }: Props<Person>) {
  return (
    <CollectionEditor
      title="Pessoas"
      addLabel="+ Nova pessoa"
      items={items}
      onChange={onChange}
      createItem={() => ({
        id: newId(), slug: '', name: '', role: '', photo: null, bio: '',
        sort_order: items.length + 1, status: 'draft',
      })}
      titleOf={(item) => item.name}
      subtitleOf={(item) => item.role}
      selectedId={selectedId}
      onSelect={onSelect}
      renderForm={(item, patch) => (
        <>
          <Field label="Nome"><TextInput value={item.name} onChange={(name) => patch({ name })} /></Field>
          <Field label="Papel"><TextInput value={item.role} onChange={(role) => patch({ role })} /></Field>
          <MediaField label="Foto" hint="Use a posição para escolher o que fica visível no recorte." item={item.photo} onChange={(photo) => patch({ photo })} folder={folderFor('pessoas', item, item.name)} />
          <Field label="Biografia"><TextArea value={item.bio} onChange={(bio) => patch({ bio })} rows={4} /></Field>
        </>
      )}
    />
  );
}

export function GalleriesSection({ items, onChange, selectedId, onSelect }: Props<Gallery>) {
  return (
    <CollectionEditor
      title="Galerias"
      addLabel="+ Nova galeria"
      items={items}
      onChange={onChange}
      createItem={() => ({
        id: newId(), slug: '', route: '', title: '', description: '',
        items: [], sort_order: items.length + 1, status: 'draft',
      })}
      titleOf={(item) => item.title}
      subtitleOf={(item) => `${item.items.length} item(ns)`}
      selectedId={selectedId}
      onSelect={onSelect}
      renderForm={(item, patch) => (
        <>
          <Field label="Título"><TextInput value={item.title} onChange={(title) => patch({ title })} /></Field>
          <Field label="Descrição"><TextArea value={item.description} onChange={(description) => patch({ description })} rows={2} /></Field>
          <MediaListField label="Fotos e vídeos" items={item.items} onChange={(next) => patch({ items: next })} folder={folderFor('galerias', item, item.title)} />
        </>
      )}
    />
  );
}
