import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';

export type Filters = { q?: string; brand?: string; tag?: string; collection?: string; sort?: string; page?: string };

export const useProducts = (filters: Filters) =>
  useQuery({
    queryKey: ['products', filters],
    queryFn: async () => {
      const query = Object.fromEntries(Object.entries(filters).filter(([, v]) => v));
      const res = await api.products.$get({ query: query as never });
      if (!res.ok) throw new Error('Could not load products');
      return res.json();
    },
  });

export const useFacets = () =>
  useQuery({ queryKey: ['facets'], queryFn: async () => (await api.products.facets.$get()).json() });

export const useProduct = (slug: string) =>
  useQuery({
    queryKey: ['product', slug],
    queryFn: async () => {
      const res = await api.products[':slug'].$get({ param: { slug } });
      if (!res.ok) throw new Error('Product not found');
      return res.json();
    },
  });
