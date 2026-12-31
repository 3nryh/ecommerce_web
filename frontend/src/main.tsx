import { useEffect } from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { RouterProvider } from '@tanstack/react-router';
import { createRoot } from 'react-dom/client';
import './index.css';
import { queryClient } from './lib/queryClient';
import { useTextReveal } from './hooks/useTextReveal';
import { initTracking } from './lib/tracking';
import { API_URL } from './lib/api';
import { router } from './router';

function reportError(message: string, stack?: string) {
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
        action: 'unhandled',
        errorMessage: message,
        device,
        userId,
        meta: stack ? { stack: stack.slice(0, 1000) } : undefined,
      }),
    }).catch(() => {});
  } catch {
    // never break the site
  }
}

if (typeof window !== 'undefined') {
  window.addEventListener('error', (e) => {
    reportError(e.message || 'Unhandled error', e.error?.stack);
  });
  window.addEventListener('unhandledrejection', (e) => {
    const msg = e.reason instanceof Error ? e.reason.message : String(e.reason);
    const stack = e.reason instanceof Error ? e.reason.stack : undefined;
    reportError(msg, stack);
  });
}

function TrackingInit() {
  useEffect(() => { initTracking(); }, []);
  return null;
}
function TextRevealInit() { useTextReveal(); return null; }

createRoot(document.getElementById('root')!).render(
  <QueryClientProvider client={queryClient}>
    <TrackingInit />
    <TextRevealInit />
    <RouterProvider router={router} />
  </QueryClientProvider>,
);
