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

/**
 * Gibt es im Browser eine gespeicherte Anmeldung? Wird sofort beim Laden gelesen
 * (ohne auf Supabase zu warten), damit die Kopfzeile gleich den richtigen Platz
 * reserviert: Initialen-Kreis oder „Anmelden“.
 */
export function hasStoredSession(): boolean {
  try {
    return Object.keys(window.localStorage).some((key) => key.startsWith('sb-') && key.endsWith('-auth-token'))
  } catch {
    return false
  }
}

/** Link zur Login-Seite, der danach wieder hierher zurückführt */
export function loginLink(currentPath: string): string {
  return `/login?weiter=${encodeURIComponent(currentPath)}`
}
