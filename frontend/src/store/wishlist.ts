import { create } from 'zustand';
import { api } from '../lib/api';
import type { Product } from '../lib/api';

type WishlistState = {
  items: Product[];
  loading: boolean;
  fetchWishlist: () => Promise<void>;
  add: (p: Product) => Promise<void>;
  remove: (id: string) => Promise<void>;
  toggle: (p: Product) => Promise<void>;
  has: (id: string) => boolean;
  clear: () => void;
};

export const useWishlist = create<WishlistState>()((set, get) => ({
  items: [],
  loading: false,
  fetchWishlist: async () => {
    set({ loading: true });
    try {
      const res = await api.wishlist.$get();
      if (res.ok) {
        const data: Product[] = await res.json();
        set({ items: data });
      }
    } finally { set({ loading: false }); }
  },
  add: async (p) => {
    const { items } = get();
    if (items.find((i) => i.id === p.id)) return;
    set({ items: [...items, p] });
    try { await api.wishlist[':productId'].$put({ param: { productId: p.id } }); } catch { await get().fetchWishlist(); }
  },
  remove: async (id) => {
    const { items } = get();
    set({ items: items.filter((i) => i.id !== id) });
    try { await api.wishlist[':productId'].$delete({ param: { productId: id } }); } catch { await get().fetchWishlist(); }
  },
  toggle: async (p) => {
    const { items } = get();
    if (items.find((i) => i.id === p.id)) {
      set({ items: items.filter((i) => i.id !== p.id) });
      try { await api.wishlist[':productId'].$delete({ param: { productId: p.id } }); } catch { await get().fetchWishlist(); }
    } else {
      set({ items: [...items, p] });
      try { await api.wishlist[':productId'].$put({ param: { productId: p.id } }); } catch { await get().fetchWishlist(); }
    }
  },
  has: (id) => get().items.some((i) => i.id === id),
  clear: () => set({ items: [] }),
}));

export const wishlistCount = (items: Product[]) => items.length;
