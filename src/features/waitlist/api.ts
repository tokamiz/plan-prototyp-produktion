import { queryOptions } from '@tanstack/react-query'
import { supabase } from '../../lib/supabase'

export async function fetchMyWaitlist(userId: string) {
  const { data, error } = await supabase
    .from('waitlist_entries')
    .select('id, created_at, product:products(id, slug, title, status)')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
  if (error) throw error
  return data
}

export const myWaitlistQuery = (userId: string) =>
  queryOptions({ queryKey: ['me', 'waitlist', userId], queryFn: () => fetchMyWaitlist(userId) })

/** Auf die Warteliste setzen; prüft die Regeln in der Datenbank (join_waitlist) */
export async function joinWaitlist(productId: string) {
  const { error } = await supabase.rpc('join_waitlist', { p_product_id: productId })
  if (error) throw error
}

export async function leaveWaitlist(entryId: string) {
  const { error } = await supabase.from('waitlist_entries').delete().eq('id', entryId)
  if (error) throw error
}
