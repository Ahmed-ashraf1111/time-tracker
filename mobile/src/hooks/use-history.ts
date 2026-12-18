import { useCallback, useEffect, useRef, useState } from 'react';

import { api, ApiError } from '@/lib/api';
import type { HistoryEntry, HistoryPage } from '@/lib/time-types';

const PAGE_SIZE = 50;

type HistoryState = {
  loading: boolean;
  refreshing: boolean;
  loadingMore: boolean;
  error: string | null;
  entries: HistoryEntry[];
  page: number;
  total: number;
};

function messageOf(e: unknown) {
  return e instanceof ApiError || e instanceof Error ? e.message : 'Something went wrong';
}

// Loads the time entries of the signed in user, newest first, 50 per page.
export function useHistory() {
  const [state, setState] = useState<HistoryState>({
    loading: true,
    refreshing: false,
    loadingMore: false,
    error: null,
    entries: [],
    page: 0,
    total: 0,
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
      const res = await api<HistoryPage>('/time-entries/my?page=1&pageSize=' + PAGE_SIZE);
      if (mounted.current) {
        setState((prev) => ({
          ...prev,
          entries: res.items,
          page: res.page,
          total: res.total,
          error: null,
        }));
      }
    } catch (e) {
      if (mounted.current) setState((prev) => ({ ...prev, error: messageOf(e) }));
    } finally {
      if (mounted.current) setState((prev) => ({ ...prev, loading: false, refreshing: false }));
    }
  }, []);

  useEffect(() => {
    load('initial');
  }, [load]);

  const loadMore = useCallback(async () => {
    if (state.loadingMore || state.entries.length >= state.total) return;
    setState((prev) => ({ ...prev, loadingMore: true }));
    try {
      const res = await api<HistoryPage>('/time-entries/my?page=' + (state.page + 1) + '&pageSize=' + PAGE_SIZE);
      if (mounted.current) {
        setState((prev) => {
          const seen = new Set(prev.entries.map((x) => x.id));
          const fresh = res.items.filter((x) => !seen.has(x.id));
          return { ...prev, entries: [...prev.entries, ...fresh], page: res.page, total: res.total };
        });
      }
    } catch (e) {
      if (mounted.current) setState((prev) => ({ ...prev, error: messageOf(e) }));
    } finally {
      if (mounted.current) setState((prev) => ({ ...prev, loadingMore: false }));
    }
  }, [state.loadingMore, state.entries.length, state.total, state.page]);

  const refresh = useCallback(() => load('refresh'), [load]);
  const reload = useCallback(() => load('initial'), [load]);

  return { ...state, refresh, reload, loadMore };
}