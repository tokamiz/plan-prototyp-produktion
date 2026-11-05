import { FunctionsHttpError } from '@supabase/supabase-js'
import { supabase } from './supabase'

/**
 * Ruft eine Edge Function auf (supabase/functions/<name>).
 * Bei einem Fehler wird die Kennung aus der Antwort ({ error: "…" }) als
 * Error.message geworfen, damit src/lib/errors.ts sie übersetzen kann.
 */
export async function callFunction<T = { ok: true }>(name: string, body: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.functions.invoke<T>(name, { body })
  if (error) {
    if (error instanceof FunctionsHttpError) {
      const payload = await error.context.json().catch(() => null)
      if (payload?.error) throw new Error(payload.error)
    }
    throw error
  }
  return data as T
}
