import { useCallback, useState } from 'react';
import { media as mediaApi } from '../../api';
import type { MediaItem } from '../../api';

/**
 * Uploads into `folder`, which is the content's own folder
 * (`passeios/canoagem`), so files land next to the item they belong to.
 */
export function useMediaUpload(folder: string) {
  const [busy, setBusy] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const uploadFiles = useCallback(
    async (files: FileList | File[]): Promise<MediaItem[]> => {
      const list = Array.from(files);
      if (!list.length) return [];
      setError(null);
      setBusy((count) => count + list.length);
      const uploaded: MediaItem[] = [];
      try {
        for (const file of list) {
          try {
            uploaded.push(await mediaApi.uploadMedia(file, folder));
          } catch (err) {
            setError(err instanceof Error ? `${file.name}: ${err.message}` : 'Erro no envio.');
          } finally {
            setBusy((count) => count - 1);
          }
        }
      } catch {
        setBusy(0);
      }
      return uploaded;
    },
    [folder],
  );

  const addEmbed = useCallback(async (url: string): Promise<MediaItem | null> => {
    setError(null);
    try {
      return await mediaApi.addEmbed(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Link não reconhecido.');
      return null;
    }
  }, []);

  return { uploadFiles, addEmbed, busy, error, setError };
}
