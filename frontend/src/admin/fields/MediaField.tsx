import { useRef } from 'react';
import { media as mediaApi } from '../../api';
import type { MediaItem } from '../../api';
import { Media } from '../../site/media';
import { Button, PositionSelect } from './controls';
import { useMediaUpload } from './use-upload';

/** A single picture: a page hero, a portrait, the logo. */
export function MediaField({
  item,
  onChange,
  folder,
  label,
  hint,
}: {
  item: MediaItem | null;
  onChange: (item: MediaItem | null) => void;
  folder: string;
  label: string;
  hint?: string;
}) {
  const fileInput = useRef<HTMLInputElement>(null);
  const { uploadFiles, busy, error } = useMediaUpload(folder);

  async function handleFiles(files: FileList | null) {
    if (!files?.length) return;
    const [uploaded] = await uploadFiles([files[0]]);
    if (uploaded) onChange({ ...uploaded, position: item?.position ?? 'center' });
  }

  if (!folder) {
    return (
      <div className="media-field media-field-single">
        <span className="field-label">{label}</span>
        <p className="notice">Dê um nome a este item para poder enviar uma imagem.</p>
      </div>
    );
  }

  return (
    <div className="media-field media-field-single">
      <span className="field-label">{label}</span>
      {hint && <span className="field-hint">{hint}</span>}

      <div className="media-single">
        <div className="media-thumb media-thumb-large">
          {item ? <Media item={item} sizes="240px" /> : <span className="media-empty">Sem imagem</span>}
        </div>

        <div className="media-single-actions">
          <Button onClick={() => fileInput.current?.click()} variant="primary">
            {item ? 'Trocar imagem' : 'Enviar imagem'}
          </Button>
          {item && <Button variant="danger" onClick={() => onChange(null)}>Remover</Button>}
          {item && (
            <PositionSelect
              value={item.position}
              onChange={(position) => onChange({ ...item, position })}
            />
          )}
          <input
            ref={fileInput}
            type="file"
            accept="image/*"
            hidden
            onChange={(event) => {
              void handleFiles(event.target.files);
              event.target.value = '';
            }}
          />
        </div>
      </div>

      {busy > 0 && <p className="notice">Enviando…</p>}
      {error && <p className="notice notice-error">{error}</p>}
    </div>
  );
}

export function emptyImage(): MediaItem {
  return mediaApi.emptyImage();
}
