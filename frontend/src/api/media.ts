import type { MediaItem } from './types';
import { request } from './client';

/**
 * Mirrors `variant_filename` in backend/app/services/images.py:
 * `/media/passeios/canoagem/canoa.jpg` + 800 -> `.../canoa-800.webp`.
 */
export function variantUrl(src: string, width: number): string {
  return src.replace(/\.[^./]+$/, `-${width}.webp`);
}

export function srcSet(item: MediaItem): string | undefined {
  if (!item.widths.length) return undefined;
  return item.widths.map((width) => `${variantUrl(item.src, width)} ${width}w`).join(', ');
}

export function embedUrl(item: MediaItem): string {
  return item.provider === 'vimeo'
    ? `https://player.vimeo.com/video/${item.src}?autoplay=1`
    : `https://www.youtube-nocookie.com/embed/${item.src}?autoplay=1&rel=0`;
}

/** A still to show before anything heavy loads. */
export function posterUrl(item: MediaItem): string | undefined {
  return item.poster ?? undefined;
}

export function uploadMedia(file: File, folder: string, alt = ''): Promise<MediaItem> {
  const form = new FormData();
  form.append('file', file);
  form.append('folder', folder);
  form.append('alt', alt);
  return request<MediaItem>('/api/admin/media/upload', { method: 'POST', formData: form });
}

export function addEmbed(url: string, alt = ''): Promise<MediaItem> {
  return request<MediaItem>('/api/admin/media/embed', { method: 'POST', body: { url, alt } });
}

export function emptyImage(src = ''): MediaItem {
  return { kind: 'image', src, widths: [], poster: null, provider: null, alt: '', caption: '', position: 'center' };
}
