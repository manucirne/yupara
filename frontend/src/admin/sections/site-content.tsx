import type { ContentBlock, SiteContent, SiteImage, ThemeColors } from '../../api';
import { Field, MediaField, NumberInput, TextArea, TextInput } from '../fields';

function byPage<T extends { page: string }>(items: T[]): [string, T[]][] {
  const pages = Array.from(new Set(items.map((item) => item.page)));
  return pages.map((page) => [page, items.filter((item) => item.page === page)]);
}

/** All the loose copy of the site, grouped by the page it appears on. */
export function TextsSection({ blocks, onChange }: { blocks: ContentBlock[]; onChange: (blocks: ContentBlock[]) => void }) {
  function patch(key: string, value: string) {
    onChange(blocks.map((block) => (block.key === key ? { ...block, value } : block)));
  }

  return (
    <div className="collection">
      <div className="collection-head"><h2>Textos</h2></div>
      {byPage(blocks).map(([page, items]) => (
        <section className="group" key={page}>
          <h3>{page}</h3>
          {items.map((block) => (
            <Field label={block.label} key={block.key}>
              {block.value.length > 80 ? (
                <TextArea value={block.value} onChange={(value) => patch(block.key, value)} rows={3} />
              ) : (
                <TextInput value={block.value} onChange={(value) => patch(block.key, value)} />
              )}
            </Field>
          ))}
        </section>
      ))}
    </div>
  );
}

/** Single images tied to a page: heroes, the logo, the community photo. */
export function ImagesSection({ images, onChange }: { images: SiteImage[]; onChange: (images: SiteImage[]) => void }) {
  function patch(key: string, media: SiteImage['media']) {
    onChange(images.map((image) => (image.key === key ? { ...image, media } : image)));
  }

  return (
    <div className="collection">
      <div className="collection-head"><h2>Imagens das páginas</h2></div>
      {byPage(images).map(([page, items]) => (
        <section className="group" key={page}>
          <h3>{page}</h3>
          {items.map((image) => (
            <MediaField
              key={image.key}
              label={image.label}
              item={image.media}
              onChange={(media) => patch(image.key, media)}
              folder={folderForKey(image.key)}
            />
          ))}
        </section>
      ))}
    </div>
  );
}

/** `home.hero` -> `paginas/home`, matching the layout on disk. */
function folderForKey(key: string): string {
  const prefix = key.split('.')[0];
  const pages: Record<string, string> = {
    site: 'site',
    home: 'paginas/home',
    about: 'paginas/quem-somos',
    community: 'paginas/comunidade',
    tours: 'paginas/passeios',
    lodgings: 'paginas/hospedagens',
    contact: 'paginas/contato',
  };
  return pages[prefix] ?? `paginas/${prefix}`;
}

const THEME_LABELS: Record<keyof ThemeColors, string> = {
  primary: 'Cor principal',
  secondary: 'Cor de destaque',
  background: 'Fundo',
  surface: 'Superfícies',
  text: 'Texto',
  muted: 'Texto secundário',
};

/** Brand, menu behaviour and colours. */
export function SettingsSection({
  settings,
  onChange,
}: {
  settings: SiteContent['site_settings'];
  onChange: (settings: SiteContent['site_settings']) => void;
}) {
  return (
    <div className="collection">
      <div className="collection-head"><h2>Marca, menu e cores</h2></div>

      <section className="group">
        <h3>Marca</h3>
        <Field label="Nome da organização">
          <TextInput value={settings.brand} onChange={(brand) => onChange({ ...settings, brand })} />
        </Field>
      </section>

      <section className="group">
        <h3>Menu</h3>
        <Field
          label="Itens por seção no menu"
          hint="Quantos passeios ou hospedagens aparecem no submenu antes do “Ver todos”. Os destaques vêm primeiro."
        >
          <NumberInput
            value={settings.nav_max_items}
            min={1}
            max={20}
            onChange={(nav_max_items) => onChange({ ...settings, nav_max_items })}
          />
        </Field>
      </section>

      <section className="group">
        <h3>Cores</h3>
        <div className="color-grid">
          {(Object.keys(THEME_LABELS) as (keyof ThemeColors)[]).map((key) => (
            <label className="color-field" key={key}>
              <span>{THEME_LABELS[key]}</span>
              <input
                type="color"
                value={settings.theme.current[key]}
                onChange={(event) =>
                  onChange({
                    ...settings,
                    theme: {
                      ...settings.theme,
                      customized: true,
                      current: { ...settings.theme.current, [key]: event.target.value },
                    },
                  })
                }
              />
            </label>
          ))}
        </div>
        <p className="field-hint">As cores aparecem na pré-visualização antes de salvar.</p>
      </section>
    </div>
  );
}
