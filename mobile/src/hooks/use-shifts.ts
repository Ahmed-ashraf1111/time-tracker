import { useCallback, useEffect, useRef, useState } from 'react';

import { api, ApiError } from '@/lib/api';
import type { Shift } from '@/lib/time-types';

type ShiftsState = {
  loading: boolean;
  refreshing: boolean;
  error: string | null;
  shifts: Shift[];
};

function messageOf(e: unknown) {
  return e instanceof ApiError || e instanceof Error ? e.message : 'Something went wrong';
}

// Loads the shifts of the signed in user and keeps only the ones that have not ended yet.
export function useShifts() {
  const [state, setState] = useState<ShiftsState>({
    loading: true,
    refreshing: false,
    error: null,
    shifts: [],
  });
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const load = useCallback(async (mode: 'initial' | 'refresh') => {
    if (mounted.current) {
      setState((prev) => ({
        ...prev,
        loading: mode === 'initial',
        refreshing: mode === 'refresh',
      }));
    }
    try {
      const all = await api<Shift[]>('/shifts/my');
      const now = Date.now();
      const upcoming = all
        .filter((s) => s.status === 'scheduled' && new Date(s.planned_end).getTime() > now)
        .sort((a, b) => new Date(a.planned_start).getTime() - new Date(b.planned_start).getTime());
      if (mounted.current) setState((prev) => ({ ...prev, shifts: upcoming, error: null }));
    } catch (e) {
      if (mounted.current) setState((prev) => ({ ...prev, error: messageOf(e) }));
    } finally {
      if (mounted.current) setState((prev) => ({ ...prev, loading: false, refreshing: false }));
    }
  }, []);

  useEffect(() => {
    load('initial');
  }, [load]);

  const refresh = useCallback(() => load('refresh'), [load]);
  const reload = useCallback(() => load('initial'), [load]);

  return { ...state, refresh, reload };
}