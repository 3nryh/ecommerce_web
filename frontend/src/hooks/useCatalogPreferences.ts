import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '../lib/api';
import type { Filters } from './useProducts';

const GUEST_PREFS_KEY = 'hbstudio-catalog-prefs';

type StoredPrefs = { sort?: string; filters?: Partial<Filters> };

export function useCatalogPreferences() {
  const [prefs, setPrefs] = useState<StoredPrefs>({});
  const [loaded, setLoaded] = useState(false);
  const initialized = useRef(false);

  const load = useCallback(() => {
    if (initialized.current) return;
    initialized.current = true;
    try {
      const raw = localStorage.getItem(GUEST_PREFS_KEY);
      if (raw) setPrefs(JSON.parse(raw));
    } catch { /* ignore */ }
    setLoaded(true);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const save = useCallback((next: StoredPrefs) => {
    setPrefs((prev) => ({ ...prev, ...next }));
    try {
      localStorage.setItem(GUEST_PREFS_KEY, JSON.stringify({ ...prefs, ...next }));
    } catch { /* ignore */ }
  }, [prefs]);

  const saveToAccount = async (next: StoredPrefs) => {
    try {
      const body: Record<string, unknown> = {};
      if (next.sort !== undefined) body.catalogSort = next.sort;
      if (next.filters !== undefined) body.catalogFilters = next.filters;
      if (Object.keys(body).length > 0) {
        await api.me['preferences'].$patch({ json: body });
      }
    } catch { /* ignore */ }
  };

  return { prefs, loaded, save, saveToAccount };
}
