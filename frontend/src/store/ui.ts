import { create } from 'zustand';

type UiState = {
  toast: string;
  cartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  notify: (message: string) => void;
};

export const useUi = create<UiState>((set) => ({
  toast: '',
  cartOpen: false,
  setCartOpen: (cartOpen) => set({ cartOpen }),
  notify: (toast) => {
    set({ toast });
    setTimeout(() => set({ toast: '' }), 2500);
  },
}));
