import type { Session } from '@supabase/supabase-js'
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { api } from './api'
import { DEMO, supabase } from './supabase'
import type { Me } from './types'

// -------- Who is signed in, and their role and quota (/api/me) --------
type State = {
  ready: boolean
  email: string | null
  me: Me | null
  refreshMe: () => void
  signOut: () => Promise<void>
}

const Context = createContext<State | null>(null)

export function SessionProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [ready, setReady] = useState(DEMO)
  const [me, setMe] = useState<Me | null>(null)
  const email = DEMO ? 'demo@shorthand.dev' : (session?.user.email ?? null)

  useEffect(() => {
    if (DEMO) return
    supabase()
      .auth.getSession()
      .then(({ data }) => {
        setSession(data.session)
        setReady(true)
      })
    const { data } = supabase().auth.onAuthStateChange((_event, next) => setSession(next))
    return () => data.subscription.unsubscribe()
  }, [])

  const refreshMe = useCallback(() => {
    api.me().then(setMe, () => setMe(null))
  }, [])

  useEffect(() => {
    if (email) refreshMe()
    else setMe(null)
  }, [email, refreshMe])

  const signOut = async () => {
    if (!DEMO) await supabase().auth.signOut()
  }

  return <Context value={{ ready, email, me, refreshMe, signOut }}>{children}</Context>
}

export function useSession(): State {
  const state = useContext(Context)
  if (!state) throw new Error('useSession must be inside SessionProvider')
  return state
}
