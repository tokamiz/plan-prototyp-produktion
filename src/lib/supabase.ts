import { createClient } from '@supabase/supabase-js'
import type { Database } from './database.types'

const url = import.meta.env.VITE_SUPABASE_URL
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!url || !anonKey) {
  throw new Error(
    'VITE_SUPABASE_URL und VITE_SUPABASE_ANON_KEY fehlen. Siehe .env.example und README.',
  )
}

/**
 * Einziger Supabase-Client der App.
 * Der anon-Key ist öffentlich; geschützt wird über Row Level Security.
 * Typen kommen aus `npm run db:types` (src/lib/database.types.ts).
 */
export const supabase = createClient<Database>(url, anonKey)
