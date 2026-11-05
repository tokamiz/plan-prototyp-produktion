import { use } from 'react'
import { AuthContext, type AuthState } from './authContext'

export function useAuth(): AuthState {
  const auth = use(AuthContext)
  if (!auth) throw new Error('useAuth muss innerhalb von <AuthProvider> verwendet werden')
  return auth
}

/**
 * Zieladresse nach dem Login aus ?weiter=… lesen.
 * Nur Pfade innerhalb der Seite sind erlaubt (kein Weiterleiten auf fremde Seiten).
 */
export function safeRedirect(target: string | null, fallback = '/konto'): string {
  if (!target || !target.startsWith('/') || target.startsWith('//') || target.includes('\\')) return fallback
  return target
}

/** Link zur Login-Seite, der danach wieder hierher zurückführt */
export function loginLink(currentPath: string): string {
  return `/login?weiter=${encodeURIComponent(currentPath)}`
}
