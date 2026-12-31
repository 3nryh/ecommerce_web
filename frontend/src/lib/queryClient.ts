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
        if (status === 429) return failureCount < 3;
        if (status >= 400 && status < 500) return false;
        return failureCount < 2;
      },
    },
  },
});
