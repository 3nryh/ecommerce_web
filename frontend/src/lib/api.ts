import { hc, type InferResponseType } from 'hono/client';
import type { AppType } from '../../../backend/src/app';

export const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3000';

export const api = hc<AppType>(API_URL, {
  fetch: (input: RequestInfo | URL, init?: RequestInit) => fetch(input, { ...init, credentials: 'include', cache: 'no-store' }),
  headers: (): Record<string, string> => {
    const token = localStorage.getItem('hb_token');
    return token ? { Authorization: `Bearer ${token}` } : {};
  },
});

export type Product = InferResponseType<typeof api.products.$get, 200>['items'][number];
