import { hc, type InferResponseType } from 'hono/client';
import type { AppType } from '../../../backend/src/app';

const isLocal = typeof window !== 'undefined' && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');
export const API_URL = import.meta.env.VITE_API_URL ?? (isLocal ? 'http://localhost:3000' : 'https://ecommerce-web-api.henrysmart7878.workers.dev');

export const api = hc<AppType>(API_URL, {
  fetch: (input: RequestInfo | URL, init?: RequestInit) => fetch(input, { ...init, credentials: 'include', cache: 'no-store' }),
  headers: (): Record<string, string> => {
    const token = localStorage.getItem('hb_token');
    return token ? { Authorization: `Bearer ${token}` } : {};
  },
});

export type Product = InferResponseType<typeof api.products.$get, 200>['items'][number];
