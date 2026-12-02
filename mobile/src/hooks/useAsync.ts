import { useCallback, useEffect, useRef, useState } from 'react';

/** Load data for a screen: { data, error, loading, reload, refreshing, refresh } */
export function useAsync<T>(fn: () => Promise<T>, deps: unknown[]) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const alive = useRef(true);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const run = useCallback(fn, deps);

  const load = useCallback(
    async (mode: 'load' | 'refresh' = 'load') => {
      if (mode === 'refresh') setRefreshing(true);
      else setLoading(true);
      setError(null);
      try {
        const value = await run();
        if (alive.current) setData(value);
      } catch (err) {
        if (alive.current) setError(err instanceof Error ? err.message : 'Something went wrong');
      } finally {
        if (alive.current) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [run],
  );

  useEffect(() => {
    alive.current = true;
    load();
    return () => {
      alive.current = false;
    };
  }, [load]);

  return { data, setData, error, loading, refreshing, reload: () => load(), refresh: () => load('refresh') };
}
