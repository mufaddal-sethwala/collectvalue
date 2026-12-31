const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

export async function fetchApi<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;

  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  if (token) {
    (headers as Record<string, string>)['Authorization'] = `Bearer ${token}`;
  }

  const res = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers,
  });

  if (res.status === 401) {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/';
    }
    throw new Error('Unauthorized');
  }

  if (!res.ok) {
    const error = await res.json().catch(() => ({ message: 'Request failed' }));
    throw new Error(error.message || 'Request failed');
  }

  return res.json();
}

export const api = {
  // Auth
  login: (email: string, password: string) =>
    fetchApi<{ accessToken: string; user: any }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  // Items
  getItems: (params?: { category?: string; limit?: number; offset?: number }) => {
    const query = new URLSearchParams();
    if (params?.category) query.set('category', params.category);
    if (params?.limit) query.set('limit', params.limit.toString());
    if (params?.offset) query.set('offset', params.offset.toString());
    return fetchApi<{ items: any[]; total: number }>(`/items?${query}`);
  },

  getItem: (id: string) => fetchApi<any>(`/items/${id}`),

  createItem: (item: any) =>
    fetchApi<any>('/items', {
      method: 'POST',
      body: JSON.stringify(item),
    }),

  updateItem: (id: string, item: any) =>
    fetchApi<any>(`/items/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(item),
    }),

  deleteItem: (id: string) =>
    fetchApi<void>(`/items/${id}`, { method: 'DELETE' }),

  importItems: (items: any[]) =>
    fetchApi<{ imported: number; errors: string[] }>('/items/import', {
      method: 'POST',
      body: JSON.stringify({ items }),
    }),

  getStats: () => fetchApi<any>('/items/stats'),

  // Valuations
  getValuations: (itemId: string) => fetchApi<any[]>(`/valuations/item/${itemId}`),

  getPriceHistory: (itemId: string, startDate?: string, endDate?: string) => {
    const query = new URLSearchParams();
    if (startDate) query.set('startDate', startDate);
    if (endDate) query.set('endDate', endDate);
    return fetchApi<any[]>(`/valuations/item/${itemId}/history?${query}`);
  },

  getCollectionHistory: (days?: number) => {
    const query = days ? `?days=${days}` : '';
    return fetchApi<any[]>(`/valuations/collection/history${query}`);
  },

  // Watchlist
  getWatchlist: () => fetchApi<any[]>('/watchlist'),

  addToWatchlist: (itemId: string, alertPriceAbove?: number, alertPriceBelow?: number) =>
    fetchApi<any>('/watchlist', {
      method: 'POST',
      body: JSON.stringify({ itemId, alertPriceAbove, alertPriceBelow }),
    }),

  removeFromWatchlist: (id: string) =>
    fetchApi<void>(`/watchlist/${id}`, { method: 'DELETE' }),

  // Matches (Admin)
  getPendingMatches: (limit?: number, offset?: number) => {
    const query = new URLSearchParams();
    if (limit) query.set('limit', limit.toString());
    if (offset) query.set('offset', offset.toString());
    return fetchApi<{ matches: any[]; total: number }>(`/matches/pending?${query}`);
  },

  getMatchStats: () => fetchApi<any>('/matches/stats'),

  approveMatch: (id: string, notes?: string) =>
    fetchApi<any>(`/matches/${id}/approve`, {
      method: 'POST',
      body: JSON.stringify({ notes }),
    }),

  rejectMatch: (id: string, notes?: string) =>
    fetchApi<any>(`/matches/${id}/reject`, {
      method: 'POST',
      body: JSON.stringify({ notes }),
    }),

  // Users (Admin)
  getUsers: () => fetchApi<any[]>('/users'),
};
