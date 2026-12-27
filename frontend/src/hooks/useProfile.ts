import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import { safeJson } from '../lib/safeJson';
import type { Product } from '../lib/api';

export type ProfileResponse = {
  id: string;
  email: string;
  name?: string;
  phone: string;
  favoriteBrands: string[];
  favoriteTags: string[];
  addresses?: Array<{ id: string; fullName: string; line: string; city: string; state: string; phone: string; isDefault: boolean }>;
};

export const useProfile = (enabled = true) =>
  useQuery({
    queryKey: ['profile'],
    enabled,
    queryFn: async () => {
      const res = await api.profile.$get();
      const json = await safeJson<ProfileResponse>(res);
      if (!json) throw new Error('Could not load profile');
      return json;
    },
  });

export const useViewed = () =>
  useQuery({
    queryKey: ['viewed'],
    queryFn: async () => {
      const res = await api.profile.viewed.$get();
      const json = await safeJson<{ viewed?: Product[] }>(res);
      return json?.viewed ?? [];
    },
  });

export function useRefresh() {
  const client = useQueryClient();
  return (key: string) => client.invalidateQueries({ queryKey: [key] });
}
