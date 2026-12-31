import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '../lib/api';
import type { Filters } from './useProducts';

const GUEST_PREFS_KEY = 'hbstudio-catalog-prefs';

type StoredPrefs = { sort?: string; filters?: Partial<Filters> };

export function useCatalogPreferences(userId?: string | null) {
  const [prefs, setPrefs] = useState<StoredPrefs>({});
  const [loaded, setLoaded] = useState(false);
  const initialized = useRef(false);
  const saveTimer = useRef<number | null>(null);
  const lastSaved = useRef<StoredPrefs>({});

  // Load once per session.
  useEffect(() => {
    if (initialized.current) return;
    initialized.current = true;
    (async () => {
      try {
        const raw = localStorage.getItem(GUEST_PREFS_KEY);
        if (raw) setPrefs(JSON.parse(raw));
      } catch { /* ignore */ }
      if (userId) {
        try {
          const res = await api.me.preferences.$get();
          if (res.ok) {
            const data = (await res.json()) as { catalogSort?: string | null; catalogFilters?: Partial<Filters> | null };
            setPrefs((prev) => ({
              sort: data.catalogSort ?? prev.sort,
              filters: data.catalogFilters ?? prev.filters,
            }));
          }
        } catch { /* ignore */ }
      }
      setLoaded(true);
    })();
  }, [userId]);

  const save = useCallback((next: StoredPrefs) => {
    setPrefs((prev) => {
      const merged = { ...prev, ...next };
      try { localStorage.setItem(GUEST_PREFS_KEY, JSON.stringify(merged)); } catch { /* ignore */ }
      return merged;
    });
  }, []);

  const saveToAccount = useCallback((next: StoredPrefs) => {
    if (!userId) return;
    if (saveTimer.current) window.clearTimeout(saveTimer.current);
    saveTimer.current = window.setTimeout(async () => {
      try {
        const body: Record<string, unknown> = {};
        if (next.sort !== undefined && next.sort !== lastSaved.current.sort) body.catalogSort = next.sort;
        if (next.filters !== undefined && JSON.stringify(next.filters) !== JSON.stringify(lastSaved.current.filters)) body.catalogFilters = next.filters;
        if (Object.keys(body).length > 0) {
          await api.me['preferences'].$patch({ json: body });
          lastSaved.current = { ...lastSaved.current, ...next };
        }
      } catch { /* ignore */ }
    }, 1000);
  }, [userId]);

  return { prefs, loaded, save, saveToAccount };
}
