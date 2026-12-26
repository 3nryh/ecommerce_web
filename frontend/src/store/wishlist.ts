import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Product } from '../lib/api';

type WishlistState = {
  items: Product[];
  add: (p: Product) => void;
  remove: (id: string) => void;
  toggle: (p: Product) => void;
  has: (id: string) => boolean;
  clear: () => void;
};

export const useWishlist = create<WishlistState>()(
  persist(
    (set, get) => ({
      items: [],
      add: (p) =>
        set((state) => {
          if (state.items.find((i) => i.id === p.id)) return state;
          return { items: [...state.items, p] };
        }),
      remove: (id) =>
        set((state) => ({ items: state.items.filter((i) => i.id !== id) })),
      toggle: (p) => {
        const { items } = get();
        if (items.find((i) => i.id === p.id)) {
          set({ items: items.filter((i) => i.id !== p.id) });
        } else {
          set({ items: [...items, p] });
        }
      },
      has: (id) => get().items.some((i) => i.id === id),
      clear: () => set({ items: [] }),
    }),
    { name: 'hbstudio-wishlist' },
  ),
);

export const wishlistCount = (items: Product[]) => items.length;
