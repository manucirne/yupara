import { useRef, useState } from 'react';
import type { MediaItem } from '../../api';
import { Media } from '../../site/media';
import { Button, PositionSelect, TextInput } from './controls';
import { useMediaUpload } from './use-upload';
import { useReorder } from './use-reorder';

/**
 * Replaces the old "one URL per line" textarea.
 *
 * Drop files (or pick them), drag the thumbnails to reorder, add a YouTube or
 * Vimeo link, and set caption/alt per item.
 */
export function MediaListField({
  items,
  onChange,
  folder,
  label,
}: {
  items: MediaItem[];
  onChange: (items: MediaItem[]) => void;
  folder: string;
  label: string;
}) {
  const fileInput = useRef<HTMLInputElement>(null);
  const [dropping, setDropping] = useState(false);
  const [embedUrl, setEmbedUrl] = useState('');
  const [expanded, setExpanded] = useState<number | null>(null);
  const { uploadFiles, addEmbed, busy, error } = useMediaUpload(folder);
  const { handlers, moveBy } = useReorder(items, onChange);

  async function handleFiles(files: FileList | File[] | null) {
    if (!files) return;
    const uploaded = await uploadFiles(files);
    if (uploaded.length) onChange([...items, ...uploaded]);
  }

  async function handleEmbed() {
    if (!embedUrl.trim()) return;
    const item = await addEmbed(embedUrl.trim());
    if (item) {
      onChange([...items, item]);
      setEmbedUrl('');
    }
  }

  function patch(index: number, changes: Partial<MediaItem>) {
    onChange(items.map((item, position) => (position === index ? { ...item, ...changes } : item)));
  }

  // Uploading needs a destination folder, and the folder is the item's own
  // name. Asking for the title first is what keeps the photos out of a
  // generic bucket.
  if (!folder) {
    return (
      <div className="media-field">
        <span className="field-label">{label}</span>
        <p className="notice">Dê um título a este item para poder enviar fotos e vídeos.</p>
      </div>
    );
  }

  return (
    <div className="media-field">
      <span className="field-label">{label}</span>

      <div
        className={`dropzone ${dropping ? 'is-dropping' : ''}`}
        onDragOver={(event) => {
          event.preventDefault();
          setDropping(true);
        }}
        onDragLeave={() => setDropping(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDropping(false);
          void handleFiles(event.dataTransfer.files);
        }}
      >
        <p>Arraste fotos ou vídeos aqui</p>
        <Button onClick={() => fileInput.current?.click()}>Escolher arquivos</Button>
        <input
          ref={fileInput}
          type="file"
          accept="image/*,video/*"
          multiple
          hidden
          onChange={(event) => {
            void handleFiles(event.target.files);
            event.target.value = '';
          }}
        />
      </div>

      <div className="embed-row">
        <TextInput value={embedUrl} onChange={setEmbedUrl} placeholder="Colar link do YouTube ou Vimeo" />
        <Button onClick={handleEmbed} disabled={!embedUrl.trim()}>Adicionar vídeo</Button>
      </div>

      {busy > 0 && <p className="notice">Enviando {busy} arquivo(s)…</p>}
      {error && <p className="notice notice-error">{error}</p>}

      <ul className="media-list">
        {items.map((item, index) => (
          <li key={`${item.src}-${index}`} className="media-row" {...handlers(index)}>
            <div className="media-thumb">
              <Media item={item} sizes="120px" />
              {item.kind !== 'image' && <span className="media-badge">{item.kind === 'embed' ? item.provider : 'vídeo'}</span>}
            </div>

            <div className="media-row-main">
              <TextInput
                value={item.caption}
                onChange={(caption) => patch(index, { caption })}
                placeholder="Legenda (opcional)"
              />
              {expanded === index && (
                <div className="media-row-extra">
                  <TextInput
                    value={item.alt}
                    onChange={(alt) => patch(index, { alt })}
                    placeholder="Descrição para leitores de tela"
                  />
                  <PositionSelect value={item.position} onChange={(position) => patch(index, { position })} />
                  <p className="field-hint">{item.src}</p>
                </div>
              )}
            </div>

            <div className="media-row-actions">
              <Button onClick={() => moveBy(index, -1)} title="Mover para cima">↑</Button>
              <Button onClick={() => moveBy(index, 1)} title="Mover para baixo">↓</Button>
              <Button onClick={() => setExpanded(expanded === index ? null : index)} title="Mais opções">⋯</Button>
              <Button
                variant="danger"
                onClick={() => onChange(items.filter((_, position) => position !== index))}
                title="Remover"
              >
                ✕
              </Button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
