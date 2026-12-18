import { useCallback, useEffect, useRef, useState } from 'react';

import { api, ApiError } from '@/lib/api';
import type { Break, BreakRule, ClockOutResult, CurrentEntry } from '@/lib/time-types';

type ClockState = {
  loading: boolean;
  refreshing: boolean;
  error: string | null;
  entry: CurrentEntry | null;
  rules: BreakRule[];
  // Which action is in flight: the clock button, the break button, or none.
  busy: 'clock' | 'break' | null;
};

function messageOf(e: unknown) {
  return e instanceof ApiError || e instanceof Error ? e.message : 'Something went wrong';
}

// Loads the open entry and break rules, and exposes the clock and break actions.
export function useClock() {
  const [state, setState] = useState<ClockState>({
    loading: true,
    refreshing: false,
    error: null,
    entry: null,
    rules: [],
    busy: null,
  });
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const patch = useCallback((next: Partial<ClockState>) => {
    if (mounted.current) setState((prev) => ({ ...prev, ...next }));
  }, []);

  const load = useCallback(
    async (mode: 'initial' | 'refresh') => {
      patch(mode === 'refresh' ? { refreshing: true } : { loading: true });
      try {
        const [entry, rules] = await Promise.all([
          api<CurrentEntry | null>('/time-entries/current'),
          api<BreakRule[]>('/break-rules'),
        ]);
        patch({ entry, rules, error: null });
      } catch (e) {
        patch({ error: messageOf(e) });
      } finally {
        patch({ loading: false, refreshing: false });
      }
    },
    [patch]
  );

  useEffect(() => {
    load('initial');
  }, [load]);

  const refresh = useCallback(() => load('refresh'), [load]);

  const clockIn = useCallback(async () => {
    patch({ busy: 'clock' });
    try {
      await api('/time-entries/clock-in', { method: 'POST' });
      const entry = await api<CurrentEntry | null>('/time-entries/current');
      patch({ entry });
    } finally {
      patch({ busy: null });
    }
  }, [patch]);

  const clockOut = useCallback(async () => {
    patch({ busy: 'clock' });
    try {
      const result = await api<ClockOutResult>('/time-entries/clock-out', { method: 'POST' });
      patch({ entry: null });
      return result;
    } finally {
      patch({ busy: null });
    }
  }, [patch]);

  const startBreak = useCallback(async () => {
    if (!state.entry) return;
    patch({ busy: 'break' });
    try {
      await api<Break>(`/time-entries/${state.entry.id}/breaks`, { method: 'POST' });
      const entry = await api<CurrentEntry | null>('/time-entries/current');
      patch({ entry });
    } finally {
      patch({ busy: null });
    }
  }, [state.entry, patch]);

  const endBreak = useCallback(
    async (breakId: string) => {
      patch({ busy: 'break' });
      try {
        await api<Break>(`/breaks/${breakId}/end`, { method: 'PATCH' });
        const entry = await api<CurrentEntry | null>('/time-entries/current');
        patch({ entry });
      } finally {
        patch({ busy: null });
      }
    },
    [patch]
  );

  return { ...state, refresh, reload: () => load('initial'), clockIn, clockOut, startBreak, endBreak };
}