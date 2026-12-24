import { create } from 'zustand';
import type { Product } from '../lib/api';

type UiState = {
  quickView: Product | null;
  toast: string;
  openQuickView: (p: Product | null) => void;
  notify: (message: string) => void;
};

export const useUi = create<UiState>((set) => ({
  quickView: null,
  toast: '',
  openQuickView: (quickView) => set({ quickView }),
  notify: (toast) => {
    set({ toast });
    setTimeout(() => set({ toast: '' }), 2500);
  },
}));
