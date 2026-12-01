import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '../../lib/api';
import type { MenuData } from '../../lib/types';

const CACHE_KEY = 'mokka.menu.v1';
const REFRESH_AFTER_MS = 60_000;

function readCache(): MenuData | null {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    return raw ? (JSON.parse(raw) as MenuData) : null;
  } catch {
    return null;
  }
}

/**
 * Loads the public menu.
 * - Renders the last cached copy instantly (fast repeat visits, survives flaky café Wi-Fi).
 * - Always revalidates from the API, and again when the tab becomes visible,
 *   so price / availability changes made in the admin appear without a manual refresh.
 */
export function useMenu() {
  const [data, setData] = useState<MenuData | null>(readCache);
  const [error, setError] = useState<Error | null>(null);
  const [loading, setLoading] = useState(true);
  const [tick, setTick] = useState(0);
  const lastFetch = useRef(0);

  useEffect(() => {
    const ctrl = new AbortController();
    setLoading(true);
    lastFetch.current = Date.now();
    api
      .publicMenu(ctrl.signal)
      .then((d) => {
        setData(d);
        setError(null);
        try {
          localStorage.setItem(CACHE_KEY, JSON.stringify(d));
        } catch {
          /* quota / private mode */
        }
      })
      .catch((e: Error) => {
        if (e.name !== 'AbortError') setError(e);
      })
      .finally(() => {
        if (!ctrl.signal.aborted) setLoading(false);
      });
    return () => ctrl.abort();
  }, [tick]);

  const reload = useCallback(() => setTick((t) => t + 1), []);

  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === 'visible' && Date.now() - lastFetch.current > REFRESH_AFTER_MS) reload();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [reload]);

  return { data, error, loading, reload };
}
