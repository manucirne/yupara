const API_URL = (import.meta.env.VITE_API_URL as string | undefined) ?? 'http://localhost:8000';
const TOKEN_KEY = 'yupara_admin_token';

export { API_URL };

export type Attribute = { key: string; value: string };
export type ChecklistItem = { label: string; checked: boolean };

export type ThemeColors = {
  primary: string;
  secondary: string;
  background: string;
  surface: string;
  text: string;
  muted: string;
};

export type SiteSettings = {
  brand: string;
  theme: { default: ThemeColors; current: ThemeColors; customized: boolean };
};

export type AdminProduct = {
  id: string;
  slug: string;
  route: string;
  title: string;
  category: string;
  description: string;
  images: string[];
  attributes: Attribute[];
  includes: ChecklistItem[];
  excludes: ChecklistItem[];
  featured: boolean;
  sort_order: number;
  status: 'draft' | 'published';
};

export type AdminPerson = {
  id: string;
  name: string;
  role: string;
  photo: string;
  photo_position: string;
  bio: string;
  sort_order: number;
  status: 'draft' | 'published';
};

export type AdminLodging = {
  id: string;
  slug: string;
  route: string;
  title: string;
  description: string;
  images: string[];
  attributes: Attribute[];
  amenities: ChecklistItem[];
  sort_order: number;
  status: 'draft' | 'published';
};

export type AdminOverview = {
  site_settings: SiteSettings;
  products: AdminProduct[];
  people: AdminPerson[];
  lodgings: AdminLodging[];
  content_blocks: ContentBlock[];
  site_images: SiteImage[];
};

export type ContentBlock = {
  key: string;
  page: string;
  label: string;
  value: string;
};

export type SiteImage = {
  key: string;
  page: string;
  label: string;
  value: string;
  position: string;
};

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string): void {
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearToken(): void {
  localStorage.removeItem(TOKEN_KEY);
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = { 'Content-Type': 'application/json', ...(options.headers as Record<string, string>) };
  if (token) headers.Authorization = `Bearer ${token}`;

  const response = await fetch(`${API_URL}${path}`, { ...options, headers });
  if (response.status === 401) {
    clearToken();
    throw new Error('Sessão expirada, faça login novamente.');
  }
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.detail ?? `Erro ${response.status}`);
  }
  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}

export async function login(email: string, password: string): Promise<void> {
  const data = await request<{ access_token: string }>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
  setToken(data.access_token);
}

export function getOverview(): Promise<AdminOverview> {
  return request<AdminOverview>('/api/overview');
}

export function getProducts(): Promise<AdminProduct[]> {
  return request<AdminProduct[]>('/api/products');
}

export function getPeople(): Promise<AdminPerson[]> {
  return request<AdminPerson[]>('/api/people');
}

export function getLodgings(): Promise<AdminLodging[]> {
  return request<AdminLodging[]>('/api/lodgings');
}

export function getContentBlocks(): Promise<ContentBlock[]> {
  return request<ContentBlock[]>('/api/content-blocks');
}

export function saveContentBlock(key: string, value: string): Promise<ContentBlock> {
  return request<ContentBlock>(`/api/admin/content-blocks/${encodeURIComponent(key)}`, {
    method: 'PUT',
    body: JSON.stringify({ value }),
  });
}

export function getSiteImages(): Promise<SiteImage[]> {
  return request<SiteImage[]>('/api/site-images');
}

export function saveSiteImage(key: string, value: string, position: string): Promise<SiteImage> {
  return request<SiteImage>(`/api/admin/site-images/${encodeURIComponent(key)}`, {
    method: 'PUT',
    body: JSON.stringify({ value, position }),
  });
}

export async function uploadImage(file: File, category: string): Promise<string> {
  const token = getToken();
  const form = new FormData();
  form.append('file', file);
  const response = await fetch(`${API_URL}/api/admin/uploads?category=${encodeURIComponent(category)}`, {
    method: 'POST',
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    body: form,
  });
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.detail ?? `Erro ${response.status} ao enviar imagem`);
  }
  const data = await response.json();
  return data.url as string;
}

export function saveTheme(colors: ThemeColors): Promise<SiteSettings> {
  return request<SiteSettings>('/api/admin/site-settings/theme', {
    method: 'PUT',
    body: JSON.stringify({ colors, customized: true }),
  });
}

export function createProduct(input: Omit<AdminProduct, 'id'>): Promise<AdminProduct> {
  return request('/api/admin/products', { method: 'POST', body: JSON.stringify(input) });
}

export function updateProduct(id: string, input: Omit<AdminProduct, 'id'>): Promise<AdminProduct> {
  return request(`/api/admin/products/${id}`, { method: 'PUT', body: JSON.stringify(input) });
}

export function deleteProduct(id: string): Promise<void> {
  return request(`/api/admin/products/${id}`, { method: 'DELETE' });
}

export function createPerson(input: Omit<AdminPerson, 'id'>): Promise<AdminPerson> {
  return request('/api/admin/people', { method: 'POST', body: JSON.stringify(input) });
}

export function updatePerson(id: string, input: Omit<AdminPerson, 'id'>): Promise<AdminPerson> {
  return request(`/api/admin/people/${id}`, { method: 'PUT', body: JSON.stringify(input) });
}

export function deletePerson(id: string): Promise<void> {
  return request(`/api/admin/people/${id}`, { method: 'DELETE' });
}

export function createLodging(input: Omit<AdminLodging, 'id'>): Promise<AdminLodging> {
  return request('/api/admin/lodgings', { method: 'POST', body: JSON.stringify(input) });
}

export function updateLodging(id: string, input: Omit<AdminLodging, 'id'>): Promise<AdminLodging> {
  return request(`/api/admin/lodgings/${id}`, { method: 'PUT', body: JSON.stringify(input) });
}

export function deleteLodging(id: string): Promise<void> {
  return request(`/api/admin/lodgings/${id}`, { method: 'DELETE' });
}
