import { useEffect } from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { RouterProvider } from '@tanstack/react-router';
import { createRoot } from 'react-dom/client';
import './index.css';
import { queryClient } from './lib/queryClient';
import { initTracking } from './lib/tracking';
import { router } from './router';

function TrackingInit() {
  useEffect(() => { initTracking(); }, []);
  return null;
}

createRoot(document.getElementById('root')!).render(
  <QueryClientProvider client={queryClient}>
    <TrackingInit />
    <RouterProvider router={router} />
  </QueryClientProvider>,
);
