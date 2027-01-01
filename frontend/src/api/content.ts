import { request } from './client';
import type { SiteContent } from './types';

/** Published content for the public site. */
export function getSiteContent(): Promise<SiteContent> {
  return request<SiteContent>('/api/content');
}

/** Same shape including drafts; requires a session. */
export function getAdminOverview(): Promise<SiteContent> {
  return request<SiteContent>('/api/admin/overview');
}
