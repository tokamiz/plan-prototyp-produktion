import { queryOptions } from '@tanstack/react-query'
import { supabase } from '../../lib/supabase'

// ---------------------------------------------------------------- Spenden-Empfänger

export async function fetchDonationRecipients() {
  const { data, error } = await supabase
    .from('donation_recipients')
    .select('id, name, description, donation_url, is_direct')
    .eq('active', true)
    .order('sort_order')
  if (error) throw error
  return data
}

export const donationRecipientsQuery = () =>
  queryOptions({ queryKey: ['donation-recipients'], queryFn: fetchDonationRecipients, staleTime: 10 * 60_000 })

// ---------------------------------------------------------------- Anfrage senden

export interface RequestOrderInput {
  items: { product_id: string; amount_cents?: number }[]
  donationRecipientId: string | null
  message: string
  contactPhone: string
}

/** Ruft die Datenbank-Funktion request_order auf. Rückgabe: IDs der angelegten Anfragen (eine pro Besitzer). */
export async function requestOrder(input: RequestOrderInput): Promise<string[]> {
  const { data, error } = await supabase.rpc('request_order', {
    p_items: input.items,
    p_donation_recipient_id: input.donationRecipientId ?? undefined,
    p_message: input.message || undefined,
    p_contact_phone: input.contactPhone || undefined,
  })
  if (error) throw error
  return data
}

// ---------------------------------------------------------------- Eigene Anfragen

export async function fetchMyOrders(userId: string) {
  const { data, error } = await supabase
    .from('orders')
    .select(
      `id, status, created_at, pickup_until, cancel_reason, message,
       donation_recipient:donation_recipients(name, donation_url, is_direct),
       items:order_items(id, product_title, offer_type, amount_cents, product:products(id, slug))`,
    )
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
  if (error) throw error
  return data
}

export type MyOrder = Awaited<ReturnType<typeof fetchMyOrders>>[number]

export const myOrdersQuery = (userId: string) =>
  queryOptions({ queryKey: ['me', 'orders', userId], queryFn: () => fetchMyOrders(userId) })

/** Eigene offene Anfrage stornieren (erlaubt nur im Status requested, siehe RLS) */
export async function cancelMyOrder(orderId: string) {
  const { error } = await supabase.from('orders').update({ status: 'cancelled' }).eq('id', orderId)
  if (error) throw error
}
