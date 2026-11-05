import type { Session, User } from '@supabase/supabase-js'
import { createContext } from 'react'
import type { Database } from '../../lib/database.types'

export type Profile = Pick<Database['public']['Tables']['profiles']['Row'], 'id' | 'display_name' | 'role'>

export interface AuthState {
  /** true, solange beim Start noch geprüft wird, ob jemand angemeldet ist */
  loading: boolean
  session: Session | null
  user: User | null
  profile: Profile | null
  isAdmin: boolean
  signOut: () => Promise<void>
}

export const AuthContext = createContext<AuthState | null>(null)
