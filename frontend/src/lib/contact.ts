import { useQuery } from '@tanstack/react-query';
import { api } from './api';

export function useContact() {
  return useQuery({
    queryKey: ['contact'],
    queryFn: async () => {
      const response = await api.contact.$get();
      if (!response.ok) throw new Error('Unable to load contact details');
      return response.json();
    },
    staleTime: Infinity,
  });
}