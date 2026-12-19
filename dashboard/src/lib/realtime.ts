import { createClient } from '@supabase/supabase-js'
import type { RealtimeChannel } from '@supabase/supabase-js'
import { loadSession } from './api'

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string
const SUPABASE_PUBLISHABLE_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string

const client = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
})

// Calls onChange whenever a time entry or a break changes. Returns a cleanup function.
export function subscribeToClockEvents(onChange: () => void): () => void {
  const token = loadSession()?.accessToken
  if (!token) return () => {}

  // The admin JWT is used so row level security applies to the subscription
  client.realtime.setAuth(token)

  const channel: RealtimeChannel = client
    .channel('clocked-in-board')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'time_entries' }, onChange)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'breaks' }, onChange)
    .subscribe()

  return () => {
    void client.removeChannel(channel)
  }
}