import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import type { Result } from '../types';

/** Carrega dados ao abrir a tela (e ao voltar para ela). */
export function useLoad<T>(loader: () => Promise<Result<T>> | null, initial: T, deps: unknown[] = []) {
  const [data, setData] = useState<T>(initial);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    const p = loader();
    if (!p) { setLoading(false); return; }
    const r = await p;
    if (r.ok) { setData(r.data); setError(null); } else setError(r.error);
    setLoading(false);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  useFocusEffect(useCallback(() => { reload(); }, [reload]));

  return { data, setData, loading, error, reload };
}
