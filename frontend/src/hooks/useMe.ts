import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';

export const useMe = () =>
  useQuery({
    queryKey: ['me'],
    queryFn: async () => {
      const res = await api.me.$get();
      return res.ok ? await res.json() : null;
    },
  });
