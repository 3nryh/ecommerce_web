import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';

export const useProfile = (enabled = true) =>
  useQuery({
    queryKey: ['profile'],
    enabled,
    queryFn: async () => {
      const res = await api.profile.$get();
      if (!res.ok) throw new Error('Could not load profile');
      return res.json();
    },
  });

export const useViewed = () =>
  useQuery({ queryKey: ['viewed'], queryFn: async () => (await api.profile.viewed.$get()).json() });

export function useRefresh() {
  const client = useQueryClient();
  return (key: string) => client.invalidateQueries({ queryKey: [key] });
}
