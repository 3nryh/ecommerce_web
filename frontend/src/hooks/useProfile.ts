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

export type MessageReply = { id: string; senderRole: 'user' | 'admin'; body: string; isRead: boolean; createdAt: string };

export type MessageThread = {
  id: string;
  name: string;
  email: string;
  message: string;
  userId: string | null;
  productId: string | null;
  productTitle: string | null;
  productSlug: string | null;
  productImage: string | null;
  productPrice: string | null;
  status: string;
  createdAt: string;
  unreadCount: number;
  replies: MessageReply[];
  lastActivity: string;
};

export async function fetchProfile(): Promise<ProfileResponse> {
  const res = await api.profile.$get();
  const json = await safeJson<ProfileResponse>(res);
  if (!json) throw new Error('Could not load profile');
  return json;
}

export async function fetchMessages(): Promise<MessageThread[]> {
  const res = await api.account.messages.$get();
  if (!res.ok) throw new Error('Failed to load messages');
  return (await res.json()) as MessageThread[];
}

export const useProfile = (enabled = true) =>
  useQuery({ queryKey: ['profile'], enabled, queryFn: fetchProfile, refetchInterval: 60_000, refetchIntervalInBackground: false });

export const useMessages = () =>
  useQuery({ queryKey: ['messages'], queryFn: fetchMessages, staleTime: 30_000, refetchInterval: 15_000, refetchIntervalInBackground: false });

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
