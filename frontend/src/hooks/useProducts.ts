import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import { safeJson } from '../lib/safeJson';
import type { Product } from '../lib/api';

export type Filters = { q?: string; brand?: string; tag?: string; collection?: string; sort?: string; page?: string };

export type ProductList = { items: Product[]; total: number; page: number; pages: number };

export type ProductDetailResponse = { product: Product; related: Product[] };

export const useProducts = (filters: Filters) =>
  useQuery({
    queryKey: ['products', filters],
    queryFn: async () => {
      const query = Object.fromEntries(Object.entries(filters).filter(([, v]) => v));
      const res = await api.products.$get({ query: query as never });
      if (!res.ok) {
        // Fall back to all products if a saved filter is invalid
        const fallback = await api.products.$get({ query: {} as never });
        if (fallback.ok) {
          const json = await safeJson<ProductList>(fallback);
          if (json) return json;
        }
        throw new Error('Could not load products');
      }
      const json = await safeJson<ProductList>(res);
      if (!json) throw new Error('Invalid response');
      return json;
    },
    refetchInterval: 60_000,
    refetchIntervalInBackground: false,
  });

export type Facets = { brands: string[]; tags: string[]; collections: { slug: string; name: string }[] };

export const useFacets = () =>
  useQuery({
    queryKey: ['facets'],
    queryFn: async () =>
      (await safeJson<Facets>(await api.products.facets.$get())) ?? { brands: [], tags: [], collections: [] },
    refetchInterval: 60_000,
    refetchIntervalInBackground: false,
  });

export const useProduct = (slug: string) =>
  useQuery({
    queryKey: ['product', slug],
    queryFn: async () => {
      const res = await api.products[':slug'].$get({ param: { slug } });
      if (!res.ok) throw new Error('Product not found');
      const json = await safeJson<ProductDetailResponse>(res);
      if (!json) throw new Error('Invalid response');
      return json;
    },
    refetchInterval: 60_000,
    refetchIntervalInBackground: false,
  });