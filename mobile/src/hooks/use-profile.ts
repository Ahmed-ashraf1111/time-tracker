import { File } from 'expo-file-system';
import { useCallback, useEffect, useRef, useState } from 'react';

import { api, ApiError } from '@/lib/api';

export type Profile = {
  id: string;
  name: string;
  role: 'employee' | 'manager' | 'admin';
  weeklyTargetHours: number;
  avatarUrl: string | null;
};

type ProfileState = {
  loading: boolean;
  refreshing: boolean;
  uploading: boolean;
  error: string | null;
  profile: Profile | null;
};

const UPLOAD_TIMEOUT_MS = 60000;

function messageOf(e: unknown) {
  return e instanceof ApiError || e instanceof Error ? e.message : 'Something went wrong';
}

// Loads the profile of the signed in user and uploads a new avatar.
export function useProfile() {
  const [state, setState] = useState<ProfileState>({
    loading: true,
    refreshing: false,
    uploading: false,
    error: null,
    profile: null,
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
      const profile = await api<Profile>('/profile');
      if (mounted.current) setState((prev) => ({ ...prev, profile, error: null }));
    } catch (e) {
      if (mounted.current) setState((prev) => ({ ...prev, error: messageOf(e) }));
    } finally {
      if (mounted.current) setState((prev) => ({ ...prev, loading: false, refreshing: false }));
    }
  }, []);

  useEffect(() => {
    load('initial');
  }, [load]);

  // Uploads the picked image and returns an error message, or null on success.
  const uploadAvatar = useCallback(async (uri: string, name: string, type: string) => {
    if (mounted.current) setState((prev) => ({ ...prev, uploading: true }));
    try {
      const form = new FormData();
      form.append('file', new File(uri), name);
      form.append('type', type);
      const res = await api<{ avatarUrl: string | null }>('/profile/avatar', {
        method: 'POST',
        formData: form,
        timeoutMs: UPLOAD_TIMEOUT_MS,
      });
      if (mounted.current) {
        setState((prev) => ({
          ...prev,
          profile: prev.profile ? { ...prev.profile, avatarUrl: res.avatarUrl } : prev.profile,
        }));
      }
      return null;
    } catch (e) {
      return messageOf(e);
    } finally {
      if (mounted.current) setState((prev) => ({ ...prev, uploading: false }));
    }
  }, []);

  const refresh = useCallback(() => load('refresh'), [load]);
  const reload = useCallback(() => load('initial'), [load]);

  return { ...state, refresh, reload, uploadAvatar };
}