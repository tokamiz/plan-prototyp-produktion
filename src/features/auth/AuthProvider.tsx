import type { Session } from '@supabase/supabase-js'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { supabase } from '../../lib/supabase'
import { AuthContext, type AuthState } from './authContext'

/**
 * Stellt allen Seiten den Login-Zustand bereit (Session + Profil mit Rolle).
 * Supabase Auth speichert die Session selbst im Browser und erneuert sie automatisch.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      setLoading(false)
    })
    const { data } = supabase.auth.onAuthStateChange((event, next) => {
      setSession(next)
      setLoading(false)
      // Nach Ab- oder Anmeldung keine Daten der vorherigen Person im Zwischenspeicher behalten
      if (event === 'SIGNED_OUT' || event === 'SIGNED_IN') {
        queryClient.removeQueries({ queryKey: ['me'] })
      }
    })
    return () => data.subscription.unsubscribe()
  }, [queryClient])

  const userId = session?.user.id
  const profile = useQuery({
    queryKey: ['me', 'profile', userId],
    enabled: Boolean(userId),
    queryFn: async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, display_name, role')
        .eq('id', userId!)
        .single()
      if (error) throw error
      return data
    },
  })

  const value = useMemo<AuthState>(
    () => ({
      loading: loading || (Boolean(userId) && profile.isPending),
      session,
      user: session?.user ?? null,
      profile: profile.data ?? null,
      isAdmin: profile.data?.role === 'admin',
      signOut: async () => {
        await supabase.auth.signOut()
      },
    }),
    [loading, session, userId, profile.isPending, profile.data],
  )

  return <AuthContext value={value}>{children}</AuthContext>
}
