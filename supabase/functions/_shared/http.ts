import { createClient } from 'npm:@supabase/supabase-js@2'
import { env } from './env.ts'

/** Erlaubt Aufrufe aus dem Browser (die Website liegt auf einer anderen Adresse als Supabase) */
export const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

export function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
}

/** Fehlerantwort mit Kennung, die das Frontend übersetzt (src/lib/errors.ts) */
export function fail(error: string, status = 400): Response {
  return json({ error }, status)
}

/**
 * Gemeinsamer Rahmen für alle Funktionen: CORS, nur POST, JSON-Body,
 * unerwartete Fehler werden protokolliert und freundlich beantwortet.
 */
export function handle(handler: (req: Request, body: Record<string, unknown>) => Promise<Response>) {
  Deno.serve(async (req) => {
    if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
    if (req.method !== 'POST') return fail('method_not_allowed', 405)
    let body: Record<string, unknown> = {}
    try {
      body = (await req.json()) ?? {}
    } catch {
      // leerer oder ungültiger Body → leeres Objekt; die Funktion prüft ihre Felder selbst
    }
    try {
      return await handler(req, body)
    } catch (error) {
      console.error(error)
      return fail('internal_error', 500)
    }
  })
}

/** Datenbankzugriff mit vollen Rechten (umgeht RLS) – nur in Edge Functions verwenden */
export const admin = createClient(env.supabaseUrl, env.serviceRoleKey, {
  auth: { persistSession: false, autoRefreshToken: false },
})

/** Angemeldete Person aus dem Authorization-Header ermitteln (null für Gäste) */
export async function currentUser(req: Request) {
  const token = req.headers.get('Authorization')?.replace(/^Bearer\s+/i, '')
  if (!token) return null
  const { data } = await admin.auth.getUser(token)
  return data.user ?? null
}

export function str(value: unknown, max: number): string {
  return typeof value === 'string' ? value.trim().slice(0, max) : ''
}

export const EMAIL_PATTERN = /^[^@\s]+@[^@\s]+\.[^@\s]+$/
export const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
