import { hc, type InferResponseType } from 'hono/client';
import type { AppType } from '../../../backend/src/app';

const isLocal = typeof window !== 'undefined' && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');
export const API_URL = import.meta.env.VITE_API_URL ?? (isLocal ? 'http://localhost:3000' : 'https://ecommerce-web-api.henrysmart7878.workers.dev');

function logFailedRequest(url: string, status: number, method: string) {
  try {
    const device = typeof navigator !== 'undefined' ? navigator.userAgent : undefined;
    const userId = typeof localStorage !== 'undefined' ? localStorage.getItem('hb_user_id') : null;
    fetch(`${API_URL}/errors/log`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({
        source: 'frontend',
        page: typeof window !== 'undefined' ? window.location.pathname : undefined,
        action: `${method} ${url}`,
        errorMessage: `API request failed: ${method} ${url} -> ${status}`,
        statusCode: status,
        device,
        userId,
      }),
    }).catch(() => {});
  } catch {
    // never break the site
  }
}

export const api = hc<AppType>(API_URL, {
  fetch: async (input: RequestInfo | URL, init?: RequestInit) => {
    const method = (init?.method ?? 'GET').toUpperCase();
    const url = typeof input === 'string' ? input : input.toString();
    try {
      const res = await fetch(input, { ...init, credentials: 'include', cache: 'no-store' });
      if (!res.ok && res.status >= 400) {
        logFailedRequest(url, res.status, method);
      }
      return res;
    } catch (err) {
      logFailedRequest(url, 0, method);
      throw err;
    }
  },
  headers: (): Record<string, string> => {
    const token = localStorage.getItem('hb_token');
    return token ? { Authorization: `Bearer ${token}` } : {};
  },
});

export type Product = InferResponseType<typeof api.products.$get, 200>['items'][number];
