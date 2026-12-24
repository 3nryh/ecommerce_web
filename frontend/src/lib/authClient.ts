import { createAuthClient } from 'better-auth/react';
import { API_URL } from './api';

export const authClient = createAuthClient({
  baseURL: API_URL,
  fetchOptions: {
    credentials: 'omit',
    auth: { type: 'Bearer', token: () => localStorage.getItem('hb_token') ?? '' },
    onSuccess: (ctx) => {
      const token = ctx.response.headers.get('set-auth-token');
      if (token) localStorage.setItem('hb_token', token);
    },
  },
});
