import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import { safeJson } from '../lib/safeJson';

export type Me = {
  id: string;
  email: string;
  name?: string;
  role?: string;
};

export const useMe = () =>
  useQuery({
    queryKey: ['me'],
    queryFn: async () => {
      const res = await api.me.$get();
      return (await safeJson<Me>(res)) ?? null;
    },
    refetchInterval: 60_000,
    refetchIntervalInBackground: false,
  });
