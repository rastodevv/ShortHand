import { createClient, type SupabaseClient } from '@supabase/supabase-js'

// -------- Supabase: sign-in only, with the public key. Data goes through our API. --------
export const DEMO = import.meta.env.VITE_DEMO === 'true'

let client: SupabaseClient | null = null

export function supabase(): SupabaseClient {
  client ??= createClient(import.meta.env.VITE_SUPABASE_URL, import.meta.env.VITE_SUPABASE_ANON_KEY)
  return client
}
