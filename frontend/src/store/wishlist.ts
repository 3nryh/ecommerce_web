import { create } from 'zustand';
import type { Product } from '../lib/api';
import { trackWishlistSave } from '../lib/tracking';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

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

async function wishlistFetch(path: string, method: string, body?: unknown) {
  const token = localStorage.getItem('hb_token');
  const res = await fetch(`${API_URL}${path}`, {
    method,
    headers: { 'Authorization': `Bearer ${token ?? ''}`, 'Content-Type': 'application/json' },
    credentials: 'include',
    body: body ? JSON.stringify(body) : undefined,
  });
  return res;
}

export const useWishlist = create<WishlistState>()((set, get) => ({
  items: [],
  loading: false,
  fetchWishlist: async () => {
    set({ loading: true });
    try {
      const res = await wishlistFetch('/wishlist', 'GET');
      if (res.ok) {
        const data: Product[] = await res.json();
        set({ items: data });
      } else {
        console.error('Wishlist fetch failed:', res.status, await res.text());
      }
    } catch (e) {
      console.error('Wishlist fetch error:', e);
    } finally {
      set({ loading: false });
    }
  },
  add: async (p: Product) => {
    const { items } = get();
    if (items.find((i) => i.id === p.id)) return;
    set({ items: [...items, p] });
    try {
      const res = await wishlistFetch(`/wishlist/${p.id}`, 'PUT');
      if (!res.ok) {
        console.error('Wishlist add failed:', res.status, await res.text());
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
      const res = await wishlistFetch(`/wishlist/${id}`, 'DELETE');
      if (!res.ok) {
        console.error('Wishlist remove failed:', res.status, await res.text());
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
        const res = await wishlistFetch(`/wishlist/${p.id}`, 'DELETE');
        if (!res.ok) {
          console.error('Wishlist toggle (remove) failed:', res.status, await res.text());
          await get().fetchWishlist();
        }
      } catch (e) {
        console.error('Wishlist toggle (remove) error:', e);
        await get().fetchWishlist();
      }
    } else {
      set({ items: [...items, p] });
      trackWishlistSave();
      try {
        const res = await wishlistFetch(`/wishlist/${p.id}`, 'PUT');
        if (!res.ok) {
          console.error('Wishlist toggle (add) failed:', res.status, await res.text());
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
