import { QueryClient } from '@tanstack/react-query';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      refetchOnWindowFocus: true,
      refetchOnReconnect: true,
      refetchOnMount: true,
      placeholderData: (prev: unknown) => prev,
retry: (failureCount, error) => {
        const status = (error as { status?: number })?.status ?? 0;
        if (status === 429) return false; // never auto-retry 429
        if (status >= 400 && status < 500) return false;
        return failureCount < 2;
      },
      retryDelay: (attemptIndex, error) => {
        const retryAfter = (error as { headers?: { get?: (k: string) => string | null } })?.headers?.get?.('retry-after');
        if (retryAfter) {
          const secs = Number(retryAfter);
          if (Number.isFinite(secs)) return secs * 1000;
        }
        return Math.min(1000 * 2 ** attemptIndex, 30000);
      },
    },
  },
});
