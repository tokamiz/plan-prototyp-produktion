import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!url || !anonKey) {
  throw new Error(
    'VITE_SUPABASE_URL und VITE_SUPABASE_ANON_KEY fehlen. Siehe .env.example und README.',
  )
}

/** Einziger Supabase-Client der App. Der anon-Key ist öffentlich; Schutz kommt über Row Level Security. */
export const supabase = createClient(url, anonKey)
