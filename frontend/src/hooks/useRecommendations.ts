import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';

export const useRecommendations = () =>
  useQuery({ queryKey: ['for-you'], queryFn: async () => (await api.recommendations.$get()).json() });
