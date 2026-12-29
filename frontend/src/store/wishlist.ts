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
    } finally {
      set({ loading: false });
    }
  },
  add: async (p: Product) => {
    const { items } = get();
    if (items.find((i) => i.id === p.id)) return;
    set({ items: [...items, p] });
    try {
      const res = await api.wishlist[':productId'].$put({ param: { productId: p.id } });
      if (!res.ok) {
        console.error('Wishlist add failed:', res.status);
        await get().fetchWishlist();
      }
    } catch (e) {
      console.error('Wishlist add error:', e);
      await get().fetchWishlist();
    }
  },
  remove: async (id: string) => {
    const { items } = get();
    set({ items: items.filter((i) => i.id !== id) });
    try {
      const res = await api.wishlist[':productId'].$delete({ param: { productId: id } });
      if (!res.ok) {
        console.error('Wishlist remove failed:', res.status);
        await get().fetchWishlist();
      }
    } catch (e) {
      console.error('Wishlist remove error:', e);
      await get().fetchWishlist();
    }
  },
  toggle: async (p: Product) => {
    const { items } = get();
    if (items.find((i) => i.id === p.id)) {
      set({ items: items.filter((i) => i.id !== p.id) });
      try {
        const res = await api.wishlist[':productId'].$delete({ param: { productId: p.id } });
        if (!res.ok) {
          console.error('Wishlist toggle (remove) failed:', res.status);
          await get().fetchWishlist();
        }
      } catch (e) {
        console.error('Wishlist toggle (remove) error:', e);
        await get().fetchWishlist();
      }
    } else {
      set({ items: [...items, p] });
      try {
        const res = await api.wishlist[':productId'].$put({ param: { productId: p.id } });
        if (!res.ok) {
          console.error('Wishlist toggle (add) failed:', res.status);
          await get().fetchWishlist();
        }
      } catch (e) {
        console.error('Wishlist toggle (add) error:', e);
        await get().fetchWishlist();
      }
    }
  },
  has: (id: string) => get().items.some((i) => i.id === id),
  clear: () => set({ items: [] }),
}));

export const wishlistCount = (items: Product[]) => items.length;
