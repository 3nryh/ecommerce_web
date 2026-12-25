import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Product } from '../lib/api';

export type CartItem = Pick<Product, 'id' | 'title' | 'priceKobo' | 'stockCount'> & {
  image: string;
  quantity: number;
};

type CartState = {
  items: CartItem[];
  add: (p: Product) => void;
  setQuantity: (id: string, quantity: number) => void;
  clear: () => void;
};

const clamp = (n: number, stock: number) => Math.max(0, Math.min(n, stock, 10));

export const useCart = create<CartState>()(
  persist(
    (set) => ({
      items: [],
      add: ({ id, title, priceKobo, stockCount, media }) =>
        set(({ items }) => {
          const found = items.find((i) => i.id === id);
          const quantity = clamp((found?.quantity ?? 0) + 1, stockCount);
          if (!quantity) return { items };
          const item = { id, title, priceKobo, stockCount, image: media.images[0] ?? '', quantity };
          return { items: found ? items.map((i) => (i.id === id ? item : i)) : [...items, item] };
        }),
      setQuantity: (id, quantity) =>
        set(({ items }) => ({
          items: items
            .map((i) => (i.id === id ? { ...i, quantity: clamp(quantity, i.stockCount) } : i))
            .filter((i) => i.quantity > 0),
        })),
      clear: () => set({ items: [] }),
    }),
    { name: 'hbstudio-cart' },
  ),
);

export const cartTotal = (items: CartItem[]) =>
  items.reduce((sum, i) => sum + i.priceKobo * i.quantity, 0);
