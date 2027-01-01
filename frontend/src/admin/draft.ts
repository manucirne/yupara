import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { admin as adminApi, ApiError, content as contentApi } from '../api';
import type { Collection } from '../api/admin';
import type { Gallery, Lodging, Person, SiteContent, Tour } from '../api';

/** Items created in the browser carry this prefix until they are POSTed. */
export const NEW_PREFIX = 'new:';

export function isNew(id: string): boolean {
  return id.startsWith(NEW_PREFIX);
}

export function newId(): string {
  return `${NEW_PREFIX}${Math.random().toString(36).slice(2, 10)}`;
}

type Collections = {
  tours: Tour[];
  lodgings: Lodging[];
  people: Person[];
  galleries: Gallery[];
};

const COLLECTIONS: Collection[] = ['tours', 'lodgings', 'people', 'galleries'];

function same(a: unknown, b: unknown): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

/**
 * Holds the whole site as an editable draft.
 *
 * Nothing reaches the server until `save()` runs, which is what makes the
 * live preview meaningful: the admin can look before committing.
 */
export function useDraft() {
  const [server, setServer] = useState<SiteContent | null>(null);
  const [draft, setDraft] = useState<SiteContent | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Set when a save is refused for lack of a session. The draft is kept in
  // memory so signing back in can resume it instead of losing the work.
  const [authExpired, setAuthExpired] = useState(false);
  const loaded = useRef(false);

  const load = useCallback(async () => {
    const data = await contentApi.getAdminOverview();
    setServer(data);
    setDraft(structuredClone(data));
  }, []);

  useEffect(() => {
    if (loaded.current) return;
    loaded.current = true;
    load().catch((err) => setError(err?.message ?? 'Erro ao carregar o conteúdo.'));
  }, [load]);

  const dirty = useMemo(() => !!draft && !!server && !same(draft, server), [draft, server]);

  const update = useCallback((patch: (current: SiteContent) => SiteContent) => {
    setDraft((current) => (current ? patch(current) : current));
  }, []);

  const discard = useCallback(() => {
    if (server) setDraft(structuredClone(server));
  }, [server]);

  const save = useCallback(async () => {
    if (!draft || !server) return;
    setSaving(true);
    setError(null);
    try {
      await persist(draft, server);
      await load();
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        setAuthExpired(true);
      } else {
        setError(err instanceof Error ? err.message : 'Erro ao salvar.');
      }
      throw err;
    } finally {
      setSaving(false);
    }
  }, [draft, server, load]);

  return { draft, server, dirty, saving, error, setError, authExpired, setAuthExpired, update, discard, save, reload: load };
}

/** Works out the smallest set of API calls that turns `server` into `draft`. */
async function persist(draft: SiteContent, server: SiteContent): Promise<void> {
  for (const collection of COLLECTIONS) {
    const next = draft[collection as keyof Collections] as { id: string }[];
    const previous = server[collection as keyof Collections] as { id: string }[];
    const previousById = new Map(previous.map((item) => [item.id, item]));

    const savedIds: string[] = [];
    for (const item of next) {
      const { id, ...input } = item as Record<string, unknown> & { id: string };
      delete (input as Record<string, unknown>).route;

      if (isNew(id)) {
        const created = await adminApi.createItem<{ id: string }>(collection, input);
        savedIds.push(created.id);
        continue;
      }
      savedIds.push(id);
      if (!same(previousById.get(id), item)) {
        await adminApi.updateItem(collection, id, input);
      }
    }

    for (const item of previous) {
      if (!next.some((candidate) => candidate.id === item.id)) {
        await adminApi.deleteItem(collection, item.id);
      }
    }

    const previousOrder = previous.map((item) => item.id);
    if (!same(savedIds, previousOrder)) {
      await adminApi.reorder(collection, savedIds);
    }
  }

  const previousBlocks = new Map(server.content_blocks.map((block) => [block.key, block.value]));
  for (const block of draft.content_blocks) {
    if (previousBlocks.get(block.key) !== block.value) {
      await adminApi.saveContentBlock(block.key, block.value);
    }
  }

  const previousImages = new Map(server.site_images.map((image) => [image.key, image.media]));
  for (const image of draft.site_images) {
    if (!same(previousImages.get(image.key), image.media)) {
      await adminApi.saveSiteImage(image.key, image.media);
    }
  }

  const settings = draft.site_settings;
  const previousSettings = server.site_settings;
  if (!same(settings.theme.current, previousSettings.theme.current)) {
    await adminApi.saveTheme(settings.theme.current);
  }
  if (settings.brand !== previousSettings.brand || settings.nav_max_items !== previousSettings.nav_max_items) {
    await adminApi.saveSettings({ brand: settings.brand, nav_max_items: settings.nav_max_items });
  }
}
