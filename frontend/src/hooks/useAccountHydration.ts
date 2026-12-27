import { useEffect, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useMe } from './useMe';
import { fetchProfile, fetchMessages } from './useProfile';
import { useCart } from '../store/cart';
import { useWishlist } from '../store/wishlist';

export function useAccountHydration() {
  const { data: me, isLoading: meLoading } = useMe();
  const queryClient = useQueryClient();
  const cart = useCart();
  const wishlist = useWishlist();
  const prevMeId = useRef<string | null>(null);
  const started = useRef(false);

  const hydrate = async () => {
    await cart.mergeGuestCart();
    await cart.fetchCart();
    await wishlist.fetchWishlist();
    await Promise.allSettled([
      queryClient.prefetchQuery({ queryKey: ['profile'], queryFn: fetchProfile }),
      queryClient.prefetchQuery({ queryKey: ['messages'], queryFn: fetchMessages }),
    ]);
  };

  useEffect(() => {
    if (meLoading) return;
    const meId = me?.id ?? null;
    const was = prevMeId.current;

    if (!started.current) {
      started.current = true;
      if (meId) void hydrate();
      else cart.loadGuestCart();
    } else if (meId && was !== meId) {
      void hydrate();
    } else if (!meId && was !== null) {
      cart.clear();
      wishlist.clear();
    }
    prevMeId.current = meId;
  }, [me, meLoading]);
}
