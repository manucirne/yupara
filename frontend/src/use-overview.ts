import { useEffect, useState } from 'react';
import { getOverview } from './api';
import type { AdminOverview, ContentBlock, SiteImage } from './api';

export function useOverview() {
  const [data, setData] = useState<AdminOverview | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    getOverview()
      .then((result) => { if (!cancelled) setData(result); })
      .catch((err) => { if (!cancelled) setError(err instanceof Error ? err.message : 'Erro ao carregar conteúdo.'); });
    return () => { cancelled = true; };
  }, []);

  return { data, error };
}

export function contentBlockMap(blocks: ContentBlock[]): Record<string, string> {
  return Object.fromEntries(blocks.map((block) => [block.key, block.value]));
}

export function siteImageMap(images: SiteImage[]): Record<string, string> {
  return Object.fromEntries(images.map((image) => [image.key, image.value]));
}

const FALLBACK_IMAGE: SiteImage = { key: '', page: '', label: '', value: '', position: 'center' };

export function siteImage(images: SiteImage[], key: string, fallbackValue: string): SiteImage {
  return images.find((image) => image.key === key) ?? { ...FALLBACK_IMAGE, key, value: fallbackValue };
}
