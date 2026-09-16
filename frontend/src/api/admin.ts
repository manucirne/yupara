import { request } from './client';
import type { ContentBlock, Gallery, Lodging, Person, SiteImage, SiteSettings, ThemeColors, Tour } from './types';

/** Fields the API accepts; id and route are derived server-side. */
export type TourInput = Omit<Tour, 'id' | 'route'>;
export type LodgingInput = Omit<Lodging, 'id' | 'route'>;
export type PersonInput = Omit<Person, 'id'>;
export type GalleryInput = Omit<Gallery, 'id' | 'route'>;

export type Collection = 'tours' | 'lodgings' | 'people' | 'galleries';

/** The four content types share one CRUD surface on the server. */
export function createItem<T>(collection: Collection, input: unknown): Promise<T> {
  return request<T>(`/api/admin/${collection}`, { method: 'POST', body: input });
}

export function updateItem<T>(collection: Collection, id: string, input: unknown): Promise<T> {
  return request<T>(`/api/admin/${collection}/${encodeURIComponent(id)}`, { method: 'PUT', body: input });
}

export function deleteItem(collection: Collection, id: string): Promise<void> {
  return request<void>(`/api/admin/${collection}/${encodeURIComponent(id)}`, { method: 'DELETE' });
}

export function reorder(collection: Collection, ids: string[]): Promise<void> {
  return request<void>(`/api/admin/order/${collection}`, { method: 'PUT', body: ids });
}

export function saveContentBlock(key: string, value: string): Promise<ContentBlock> {
  return request<ContentBlock>(`/api/admin/content-blocks/${encodeURIComponent(key)}`, {
    method: 'PUT',
    body: { value },
  });
}

export function saveSiteImage(key: string, media: SiteImage['media']): Promise<SiteImage> {
  return request<SiteImage>(`/api/admin/site-images/${encodeURIComponent(key)}`, {
    method: 'PUT',
    body: { media },
  });
}

export function saveTheme(colors: ThemeColors): Promise<SiteSettings> {
  return request<SiteSettings>('/api/admin/settings/theme', {
    method: 'PUT',
    body: { colors, customized: true },
  });
}

export function saveSettings(input: { brand?: string; nav_max_items?: number }): Promise<SiteSettings> {
  return request<SiteSettings>('/api/admin/settings', { method: 'PUT', body: input });
}

export type { ContentBlock, Gallery, Lodging, Person, SiteImage, SiteSettings, Tour };
