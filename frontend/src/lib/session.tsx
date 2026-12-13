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
  demoSignIn: () => void // demo mode only: there's no real account to sign in to
  signOut: () => Promise<void>
}

const Context = createContext<State | null>(null)

export function SessionProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [ready, setReady] = useState(DEMO)
  const [me, setMe] = useState<Me | null>(null)
  // Demo mode starts signed in; signing out is remembered for the tab, so the signed-out
  // flow (type, send, sign in, message kept) can be tried and tested without an account.
  const [demoOut, setDemoOut] = useState(() => DEMO && sessionStorage.getItem('shorthand.demo.out') === '1')
  const email = DEMO ? (demoOut ? null : 'demo@shorthand.dev') : (session?.user.email ?? null)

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
    if (!DEMO) return void (await supabase().auth.signOut())
    sessionStorage.setItem('shorthand.demo.out', '1')
    setDemoOut(true)
  }
  const demoSignIn = () => {
    sessionStorage.removeItem('shorthand.demo.out')
    setDemoOut(false)
  }

  return <Context value={{ ready, email, me, refreshMe, signOut, demoSignIn }}>{children}</Context>
}

export function useSession(): State {
  const state = useContext(Context)
  if (!state) throw new Error('useSession must be inside SessionProvider')
  return state
}
