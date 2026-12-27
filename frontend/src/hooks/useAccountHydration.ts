import { useEffect, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useMe } from './useMe';
import { useCart } from '../store/cart';
import { useWishlist } from '../store/wishlist';

export function useAccountHydration() {
  const { data: me, isLoading: meLoading } = useMe();
  const queryClient = useQueryClient();
  const cart = useCart();
  const wishlist = useWishlist();
  const prevMeId = useRef<string | null>(null);
  const hydrated = useRef(false);

  useEffect(() => {
    if (meLoading) return;

    const meId = me?.id ?? null;

    if (!hydrated.current) {
      hydrated.current = true;
      if (meId) {
        void cart.fetchCart().then(() => wishlist.fetchWishlist());
      } else {
        cart.loadGuestCart();
      }
      return;
    }

    if (meId && prevMeId.current !== meId) {
      void (async () => {
        await cart.mergeGuestCart();
        await cart.fetchCart();
        await wishlist.fetchWishlist();
        queryClient.invalidateQueries({ queryKey: ['profile'] });
        queryClient.invalidateQueries({ queryKey: ['messages'] });
      })();
    } else if (!meId && prevMeId.current !== null) {
      cart.clear();
      wishlist.clear();
    }
    prevMeId.current = meId;
  }, [me, meLoading]);
}
