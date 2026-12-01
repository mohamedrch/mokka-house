import type { AdminUser, Category, DashboardStats, MenuData, Product, QrInfo, Settings } from './types';

/** Empty when the API is served from the same origin (default). */
export const API_BASE = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '');

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public details?: { path: string; message: string }[],
  ) {
    super(message);
  }
}

export const UNAUTHORIZED_EVENT = 'mokka:unauthorized';

async function request<T>(path: string, init: { method?: string; body?: unknown; signal?: AbortSignal } = {}): Promise<T> {
  const isForm = init.body instanceof FormData;
  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      method: init.method ?? 'GET',
      credentials: 'include',
      signal: init.signal,
      headers: init.body && !isForm ? { 'Content-Type': 'application/json' } : undefined,
      body: init.body ? (isForm ? (init.body as FormData) : JSON.stringify(init.body)) : undefined,
    });
  } catch (err) {
    if ((err as Error).name === 'AbortError') throw err;
    throw new ApiError(0, 'Network error — check your connection and try again.');
  }

  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && path.startsWith('/api/admin')) window.dispatchEvent(new Event(UNAUTHORIZED_EVENT));
    throw new ApiError(res.status, data.error ?? `Request failed (${res.status})`, data.details);
  }
  return data as T;
}

/** Resolves image paths returned by the API (e.g. /uploads/x.webp) against the API origin. */
export const assetUrl = (path?: string | null) => (!path ? '' : /^https?:/.test(path) ? path : `${API_BASE}${path}`);

export type ProductPayload = Omit<Product, '_id' | 'slug' | 'category' | 'updatedAt'> & { category: string; slug?: string };
export type CategoryPayload = Pick<Category, 'name' | 'description' | 'active'> & { slug?: string };

export const api = {
  publicMenu: (signal?: AbortSignal) => request<MenuData>('/api/public/menu', { signal }),

  auth: {
    me: () => request<{ user: AdminUser }>('/api/auth/me'),
    login: (email: string, password: string) =>
      request<{ user: AdminUser }>('/api/auth/login', { method: 'POST', body: { email, password } }),
    logout: () => request<void>('/api/auth/logout', { method: 'POST' }),
  },

  stats: () => request<DashboardStats>('/api/admin/stats'),

  products: {
    list: (params: { search?: string; category?: string; status?: string } = {}) => {
      const qs = new URLSearchParams(Object.entries(params).filter(([, v]) => v) as [string, string][]);
      return request<{ products: Product[] }>(`/api/admin/products${qs.size ? `?${qs}` : ''}`);
    },
    get: (id: string) => request<{ product: Product }>(`/api/admin/products/${id}`),
    create: (body: ProductPayload) => request<{ product: Product }>('/api/admin/products', { method: 'POST', body }),
    update: (id: string, body: ProductPayload) =>
      request<{ product: Product }>(`/api/admin/products/${id}`, { method: 'PUT', body }),
    patch: (id: string, body: Partial<Pick<Product, 'available' | 'featured' | 'seasonal' | 'archived' | 'price'>>) =>
      request<{ product: Product }>(`/api/admin/products/${id}`, { method: 'PATCH', body }),
    remove: (id: string) => request<void>(`/api/admin/products/${id}`, { method: 'DELETE' }),
  },

  categories: {
    list: () => request<{ categories: Category[] }>('/api/admin/categories'),
    create: (body: CategoryPayload) => request<{ category: Category }>('/api/admin/categories', { method: 'POST', body }),
    update: (id: string, body: CategoryPayload) =>
      request<{ category: Category }>(`/api/admin/categories/${id}`, { method: 'PUT', body }),
    reorder: (ids: string[]) =>
      request<{ categories: Category[] }>('/api/admin/categories/reorder', { method: 'PUT', body: { ids } }),
    remove: (id: string) => request<void>(`/api/admin/categories/${id}`, { method: 'DELETE' }),
  },

  settings: {
    get: () => request<{ settings: Settings }>('/api/admin/settings'),
    update: (body: Settings) => request<{ settings: Settings }>('/api/admin/settings', { method: 'PUT', body }),
  },

  uploadImage: (file: File, kind: 'product' | 'logo') => {
    const form = new FormData();
    form.append('kind', kind);
    form.append('image', file);
    return request<{ image: { url: string; thumbUrl: string } }>('/api/admin/uploads', { method: 'POST', body: form });
  },

  qr: {
    info: () => request<QrInfo>('/api/admin/qr'),
    svgUrl: (download = false) => `${API_BASE}/api/admin/qr/code.svg${download ? '?download=1' : ''}`,
    pngUrl: (size: number, download = false) =>
      `${API_BASE}/api/admin/qr/code.png?size=${size}${download ? '&download=1' : ''}`,
    posterUrl: (download = false) => `${API_BASE}/api/admin/qr/poster.svg${download ? '?download=1' : ''}`,
  },
};
