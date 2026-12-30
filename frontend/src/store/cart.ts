import { create } from 'zustand';
import { api } from '../lib/api';
import { trackAddToCart } from '../lib/tracking';
import type { Product } from '../lib/api';

export type CartItem = Pick<Product, 'id' | 'title' | 'priceKobo' | 'stockCount'> & {
  cartItemId?: string;
  image: string;
  quantity: number;
};

type CartState = {
  items: CartItem[];
  loading: boolean;
  adding: boolean;
  merging: boolean;
  error: string | null;
  add: (p: Product) => Promise<void>;
  setQuantity: (id: string, quantity: number) => Promise<void>;
  remove: (id: string) => Promise<void>;
  clear: () => Promise<void>;
  fetchCart: () => Promise<void>;
  mergeGuestCart: () => Promise<void>;
  loadGuestCart: () => void;
  isLoggedIn: () => boolean;
};

const clamp = (n: number, stock: number) => Math.max(0, Math.min(n, stock, 10));

type CartProduct = { title: string; priceKobo: number; stockCount: number; media?: { images?: string[] } | null };
type CartRow = { id: string; productId: string; quantity: number; product: CartProduct };
type CartResponse = { items: CartRow[] };

const GUEST_CART_KEY = 'hbstudio-cart-guest';

const loadGuestCart = (): CartItem[] => {
  try {
    const raw = localStorage.getItem(GUEST_CART_KEY);
    if (!raw) return [];
    const parsed: CartItem[] = JSON.parse(raw);
    return parsed;
  } catch { return []; }
};

const saveGuestCart = (items: CartItem[]) => {
  try {
    if (items.length === 0) localStorage.removeItem(GUEST_CART_KEY);
    else localStorage.setItem(GUEST_CART_KEY, JSON.stringify(items));
  } catch { /* ignore */ }
};

const isLoggedIn = () => !!localStorage.getItem('hb_token');

export const useCart = create<CartState>()((set, get) => ({
  items: [],
  loading: false,
  adding: false,
  merging: false,
  error: null,
  add: async (p) => {
    const { items, adding } = get();
    if (adding) return;
    set({ adding: true, error: null });
    try {
      const found = items.find((i) => i.id === p.id);
      if (!found) trackAddToCart();
      const quantity = clamp((found?.quantity ?? 0) + 1, p.stockCount);
      if (!quantity) return;
      const item: CartItem = { id: p.id, title: p.title, priceKobo: p.priceKobo, stockCount: p.stockCount, image: p.media.images[0] ?? '', quantity, cartItemId: found?.cartItemId };
      const updated = found ? items.map((i) => (i.id === p.id ? item : i)) : [...items, item];
      set({ items: updated });
      saveGuestCart(updated);
      if (isLoggedIn()) {
        try {
          if (found?.cartItemId) {
            await api.cart[':id'].$patch({ param: { id: found.cartItemId }, json: { quantity } });
          } else {
            const res = await api.cart.items.$post({ json: { productId: p.id, quantity } });
            if (res.ok) {
              const created = (await res.json()) as { id: string };
              if (created?.id) set({ items: updated.map((i) => (i.id === p.id ? { ...i, cartItemId: created.id } : i)) });
            } else {
              set({ items: items, error: 'Failed to add to cart' });
            }
          }
        } catch {
          set({ items: items, error: 'Failed to add to cart' });
        }
      }
    } finally {
      set({ adding: false });
    }
  },
  setQuantity: async (id, quantity) => {
    const { items } = get();
    const found = items.find((i) => i.id === id);
    if (!found) return;
    const previous = items.find((i) => i.id === id);
    const clamped = clamp(quantity, found.stockCount);
    set({ error: null });
    if (clamped === 0) {
      const updated = items.filter((i) => i.id !== id);
      set({ items: updated });
      saveGuestCart(updated);
      if (isLoggedIn() && found.cartItemId) {
        try { await api.cart[':id'].$delete({ param: { id: found.cartItemId } }); } catch {
          set({ items: items, error: 'Failed to update cart' });
        }
      }
      return;
    }
    const updated = items.map((i) => (i.id === id ? { ...i, quantity: clamped } : i));
    set({ items: updated });
    saveGuestCart(updated);
    if (isLoggedIn() && found.cartItemId) {
      try { await api.cart[':id'].$patch({ param: { id: found.cartItemId }, json: { quantity: clamped } }); } catch {
        set({ items: previous ? [...items.map((i) => i.id === id ? previous : i)] : items, error: 'Failed to update cart' });
      }
    }
  },
  remove: async (id) => {
    const { items } = get();
    const found = items.find((i) => i.id === id);
    const previous = items.find((i) => i.id === id);
    const updated = items.filter((i) => i.id !== id);
    set({ items: updated, error: null });
    saveGuestCart(updated);
    if (isLoggedIn() && found?.cartItemId) {
      try { await api.cart[':id'].$delete({ param: { id: found.cartItemId } }); } catch {
        set({ items: previous ? [...items, previous] : items, error: 'Failed to remove item' });
      }
    }
  },
  clear: async () => {
    const { items } = get();
    const previous = [...items];
    set({ items: [], error: null });
    saveGuestCart([]);
    if (isLoggedIn()) {
      for (const item of items) {
        if (item.cartItemId) {
          try { await api.cart[':id'].$delete({ param: { id: item.cartItemId } }); } catch {
            set({ items: previous, error: 'Failed to clear cart' });
            return;
          }
        }
      }
    }
  },
  fetchCart: async () => {
    set({ loading: true, error: null });
    try {
      const res = await api.cart.$get();
      if (res.ok) {
        const body = (await res.json()) as CartResponse;
        const items: CartItem[] = (body.items ?? []).map((ci) => ({
          id: ci.productId,
          title: ci.product?.title ?? '',
          priceKobo: ci.product?.priceKobo ?? 0,
          stockCount: ci.product?.stockCount ?? 10,
          image: ci.product?.media?.images?.[0] ?? '',
          quantity: ci.quantity,
          cartItemId: ci.id,
        }));
        set({ items });
      } else {
        set({ error: 'Failed to load cart' });
      }
    } catch { set({ error: 'Failed to load cart' }); } finally { set({ loading: false }); }
  },
  mergeGuestCart: async () => {
    const { merging } = get();
    if (merging) return;
    const guest = loadGuestCart();
    if (guest.length === 0) return;
    set({ merging: true, error: null });
    try {
      await api.cart.merge.$post({ json: { items: guest.map((i) => ({ productId: i.id, quantity: i.quantity })) } });
      localStorage.removeItem(GUEST_CART_KEY);
      await get().fetchCart();
    } catch {
      set({ error: 'Failed to merge guest cart' });
    } finally {
      set({ merging: false });
    }
  },
  loadGuestCart: () => {
    set({ items: loadGuestCart() });
  },
  isLoggedIn,
}));

export const cartTotal = (items: CartItem[]) =>
  items.reduce((sum, i) => sum + i.priceKobo * i.quantity, 0);
