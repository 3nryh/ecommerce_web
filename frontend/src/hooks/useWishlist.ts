import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';

export const useWishlist = (enabled = true) =>
  useQuery({
    queryKey: ['wishlist'],
    enabled,
    queryFn: async () => (await api.wishlist.$get()).json(),
  });
