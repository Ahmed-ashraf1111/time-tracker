import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { api, ApiError, clearSession, loadSession, saveSession, setUnauthorizedHandler } from '../lib/api'
import type { LoginResponse, Profile } from '../types'

type AuthState = {
  profile: Profile | null
  loading: boolean
  expiredNotice: boolean
  login: (email: string, password: string) => Promise<void>
  logout: () => void
  dismissExpiredNotice: () => void
}

const AuthContext = createContext<AuthState | null>(null)

function isStaff(profile: Profile) {
  return profile.role === 'admin' || profile.role === 'manager'
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [profile, setProfile] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(true)
  const [expiredNotice, setExpiredNotice] = useState(false)

  const logout = useCallback(() => {
    clearSession()
    setProfile(null)
  }, [])

  // Any 401 from the API ends the session
  useEffect(() => {
    setUnauthorizedHandler(() => {
      clearSession()
      setProfile(null)
      setExpiredNotice(true)
    })
    return () => setUnauthorizedHandler(null)
  }, [])

  // Restore the session when the page loads
  useEffect(() => {
    const session = loadSession()
    if (!session) {
      setLoading(false)
      return
    }
    api<Profile>('/profile')
      .then((p) => {
        if (isStaff(p)) setProfile(p)
        else clearSession()
      })
      .catch(() => clearSession())
      .finally(() => setLoading(false))
  }, [])

  // Auto-logout when the token expires
  useEffect(() => {
    if (!profile) return
    const session = loadSession()
    if (!session) return
    const ms = session.expiresAt * 1000 - Date.now()
    const timer = setTimeout(() => {
      clearSession()
      setProfile(null)
      setExpiredNotice(true)
    }, Math.max(ms, 0))
    return () => clearTimeout(timer)
  }, [profile])

  const login = useCallback(async (email: string, password: string) => {
    setExpiredNotice(false)
    const res = await api<LoginResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    })
    const p = await api<Profile>('/profile', {}, res.accessToken)
    if (!isStaff(p)) {
      throw new ApiError(403, 'This dashboard is for managers and admins only.')
    }
    saveSession({ accessToken: res.accessToken, expiresAt: res.expiresAt })
    setProfile(p)
  }, [])

  const dismissExpiredNotice = useCallback(() => setExpiredNotice(false), [])

  const value = useMemo(
    () => ({ profile, loading, expiredNotice, login, logout, dismissExpiredNotice }),
    [profile, loading, expiredNotice, login, logout, dismissExpiredNotice],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}