import { useEffect, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useMe } from './useMe';
import { fetchProfile, fetchMessages } from './useProfile';
import { useCart } from '../store/cart';
import { useWishlist } from '../store/wishlist';
import { api } from '../lib/api';

export function useAccountHydration() {
  const { data: me, isLoading: meLoading } = useMe();
  const queryClient = useQueryClient();
  const cart = useCart();
  const wishlist = useWishlist();
  const prevMeId = useRef<string | null>(null);
  const started = useRef(false);
  const guestMerged = useRef(false);
  const prefsLoaded = useRef(false);

  const hydrate = async () => {
    if (!guestMerged.current) {
      await cart.mergeGuestCart();
      guestMerged.current = true;
    }
    await cart.fetchCart();
    await wishlist.fetchWishlist();
    if (!prefsLoaded.current) {
      try {
        const res = await api.me['preferences'].$get();
        if (res.ok) {
          const data = await res.json();
          const prefs: Record<string, unknown> = {};
          if (data.catalogSort) prefs.catalogSort = data.catalogSort;
          if (data.catalogFilters) prefs.catalogFilters = data.catalogFilters;
          try {
            localStorage.setItem('hbstudio-catalog-prefs', JSON.stringify(prefs));
          } catch { /* ignore */ }
        }
      } catch { /* ignore */ }
      prefsLoaded.current = true;
    }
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
      guestMerged.current = false;
      prefsLoaded.current = false;
      void hydrate();
    } else if (!meId && was !== null) {
      guestMerged.current = false;
      prefsLoaded.current = false;
      cart.clear();
      wishlist.clear();
    }
    prevMeId.current = meId;
  }, [me, meLoading]);
}
