/**
 * Datenzugriffe des Admin-Bereichs.
 * Alle Schreibrechte prüft die Datenbank (Row Level Security: nur Rolle admin).
 */
import type { Database } from '../../lib/database.types'
import { supabase } from '../../lib/supabase'
import { removeImages } from './images'
import { slugify, uniqueSlug } from './slug'

type Tables = Database['public']['Tables']
export type ProductInsert = Omit<Tables['products']['Insert'], 'slug' | 'owner_id'>
export type PostInsert = Omit<Tables['posts']['Insert'], 'slug' | 'author_id'>
export type RecipientRow = Tables['donation_recipients']['Row']
export type OrderStatus = Database['public']['Enums']['order_status']
export type MessageStatus = Database['public']['Enums']['message_status']

/** Fehler werfen; bei Abfragen ohne Fehler ist data immer gesetzt (Supabase liefert dann [] bzw. das Objekt) */
function check<T>({ data, error }: { data: T; error: unknown }): NonNullable<T> {
  if (error) throw error
  return data as NonNullable<T>
}

async function count(query: PromiseLike<{ count: number | null; error: unknown }>) {
  const { count: n, error } = await query
  if (error) throw error
  return n ?? 0
}

/** Freien Slug für eine Tabelle finden (der eigene Datensatz zählt nicht als belegt) */
async function freeSlug(table: 'products' | 'posts', title: string, ownId?: string) {
  const base = slugify(title)
  const rows = check(await supabase.from(table).select('id, slug').like('slug', `${base}%`))
  return uniqueSlug(base, rows.filter((r) => r.id !== ownId).map((r) => r.slug))
}

// ---------------------------------------------------------------- Übersicht

export async function fetchDashboard() {
  const soon = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString()
  const [confirmed, pending, requested, confirmedOrders, expiring, newMessages, mailErrors, waiting, products] =
    await Promise.all([
      count(supabase.from('subscribers').select('id', { count: 'exact', head: true }).eq('status', 'confirmed')),
      count(supabase.from('subscribers').select('id', { count: 'exact', head: true }).eq('status', 'pending')),
      count(supabase.from('orders').select('id', { count: 'exact', head: true }).eq('status', 'requested')),
      count(supabase.from('orders').select('id', { count: 'exact', head: true }).eq('status', 'confirmed')),
      count(
        supabase
          .from('orders')
          .select('id', { count: 'exact', head: true })
          .in('status', ['requested', 'confirmed'])
          .lt('pickup_until', soon),
      ),
      count(supabase.from('contact_messages').select('id', { count: 'exact', head: true }).eq('status', 'new')),
      count(
        supabase
          .from('email_outbox')
          .select('id', { count: 'exact', head: true })
          .is('sent_at', null)
          .not('last_error', 'is', null),
      ),
      count(supabase.from('waitlist_entries').select('id', { count: 'exact', head: true })),
      supabase.from('products').select('offer_type, status').then(check),
    ])
  return {
    subscribers: { confirmed, pending },
    orders: { requested, confirmed: confirmedOrders, expiring },
    newMessages,
    mailErrors,
    waiting,
    products,
  }
}

// ---------------------------------------------------------------- Stücke

export async function fetchAdminProducts() {
  return check(
    await supabase
      .from('products')
      .select(
        'id, slug, title, offer_type, price_cents, status, created_at, category:categories(name), images:product_images(path, alt, sort_order), waitlist:waitlist_entries(count)',
      )
      .order('created_at', { ascending: false }),
  )
}

export async function fetchAdminProduct(id: string) {
  return check(
    await supabase
      .from('products')
      .select('*, images:product_images(id, path, alt, sort_order)')
      .eq('id', id)
      .single(),
  )
}

export async function saveProduct(values: ProductInsert, id?: string) {
  const slug = await freeSlug('products', values.title, id)
  if (id) {
    return check(await supabase.from('products').update({ ...values, slug }).eq('id', id).select('id').single())
  }
  return check(await supabase.from('products').insert({ ...values, slug }).select('id').single())
}

/** Stück löschen, inklusive seiner Fotos im Speicher. Anfragen bleiben als Verlauf erhalten. */
export async function deleteProduct(id: string, imagePaths: string[]) {
  check(await supabase.from('products').delete().eq('id', id))
  await removeImages(imagePaths)
}

export async function addProductImage(productId: string, path: string, sortOrder: number) {
  check(await supabase.from('product_images').insert({ product_id: productId, path, sort_order: sortOrder }))
}

export async function updateProductImage(id: string, values: { alt?: string; sort_order?: number }) {
  check(await supabase.from('product_images').update(values).eq('id', id))
}

export async function deleteProductImage(id: string, path: string) {
  check(await supabase.from('product_images').delete().eq('id', id))
  await removeImages([path])
}

// ---------------------------------------------------------------- Blog

export async function fetchAdminPosts() {
  return check(
    await supabase
      .from('posts')
      .select('id, slug, title, published, published_at, created_at, cover_path')
      .order('created_at', { ascending: false }),
  )
}

export async function fetchAdminPost(id: string) {
  return check(await supabase.from('posts').select('*').eq('id', id).single())
}

export async function savePost(values: PostInsert, id?: string) {
  const slug = await freeSlug('posts', values.title, id)
  // Beim ersten Veröffentlichen das Datum setzen
  const published_at = values.published ? (values.published_at ?? new Date().toISOString()) : values.published_at
  const row = { ...values, slug, published_at }
  if (id) return check(await supabase.from('posts').update(row).eq('id', id).select('id').single())
  return check(await supabase.from('posts').insert(row).select('id').single())
}

export async function deletePost(id: string, coverPath: string | null) {
  check(await supabase.from('posts').delete().eq('id', id))
  if (coverPath) await removeImages([coverPath])
}

// ---------------------------------------------------------------- Anfragen

export async function fetchAdminOrders() {
  const orders = check(
    await supabase
      .from('orders')
      .select(
        `id, user_id, status, created_at, pickup_until, cancel_reason, message, contact_phone,
         customer:profiles!orders_user_id_fkey(display_name),
         donation_recipient:donation_recipients(name, donation_url, is_direct),
         items:order_items(id, product_title, offer_type, amount_cents, product:products(slug))`,
      )
      .order('created_at', { ascending: false }),
  )
  // E-Mail-Adressen über eine eigene Funktion (liegen im geschützten Login-Bereich)
  const ids = [...new Set(orders.map((o) => o.user_id))]
  const emails = ids.length ? check(await supabase.rpc('admin_user_emails', { p_ids: ids })) : []
  return orders.map((o) => ({ ...o, email: emails.find((e) => e.id === o.user_id)?.email ?? null }))
}

export type AdminOrder = Awaited<ReturnType<typeof fetchAdminOrders>>[number]

export async function setOrderStatus(id: string, status: OrderStatus) {
  check(await supabase.from('orders').update({ status }).eq('id', id))
}

export async function extendPickup(id: string, currentUntil: string, days: number) {
  // Ab heute verlängern, falls die Frist schon fast abgelaufen ist
  const base = Math.max(Date.parse(currentUntil), Date.now())
  const pickup_until = new Date(base + days * 24 * 60 * 60 * 1000).toISOString()
  check(await supabase.from('orders').update({ pickup_until }).eq('id', id))
}

// ---------------------------------------------------------------- Spenden-Empfänger

export async function fetchAdminRecipients() {
  return check(await supabase.from('donation_recipients').select('*').order('sort_order'))
}

export async function saveRecipient(
  values: Pick<RecipientRow, 'name' | 'description' | 'donation_url' | 'active' | 'sort_order'>,
  id?: string,
) {
  if (id) check(await supabase.from('donation_recipients').update(values).eq('id', id))
  else check(await supabase.from('donation_recipients').insert({ ...values, is_direct: false }))
}

// ---------------------------------------------------------------- Newsletter

export async function fetchNewsletters() {
  const issues = check(
    await supabase
      .from('newsletters')
      .select('id, subject, sent_at, recipient_count')
      .order('sent_at', { ascending: false }),
  )
  // Versandstand: wie viele Mails pro Ausgabe schon raus sind
  return Promise.all(
    issues.map(async (issue) => ({
      ...issue,
      delivered: await count(
        supabase
          .from('email_outbox')
          .select('id', { count: 'exact', head: true })
          .eq('kind', 'newsletter')
          .eq('payload->>newsletter_id', issue.id)
          .not('sent_at', 'is', null),
      ),
    })),
  )
}

// ---------------------------------------------------------------- Nachrichten

export async function fetchMessages() {
  return check(
    await supabase
      .from('contact_messages')
      .select('id, name, email, subject, message, status, created_at, product:products(title, slug)')
      .order('created_at', { ascending: false }),
  )
}

export async function setMessageStatus(id: string, status: MessageStatus) {
  check(await supabase.from('contact_messages').update({ status }).eq('id', id))
}

export async function deleteMessage(id: string) {
  check(await supabase.from('contact_messages').delete().eq('id', id))
}

// ---------------------------------------------------------------- Kategorien

export async function fetchAdminCategories() {
  return check(
    await supabase.from('categories').select('id, slug, name, sort_order, products(count)').order('sort_order'),
  )
}

export async function saveCategory(values: { name: string; sort_order: number }, id?: string): Promise<string> {
  if (id) {
    // Slug bleibt beim Umbenennen gleich, damit geteilte Links (?kategorie=…) weiter funktionieren
    check(await supabase.from('categories').update(values).eq('id', id))
    return id
  }
  const base = slugify(values.name)
  const rows = check(await supabase.from('categories').select('slug').like('slug', `${base}%`))
  const created = check(
    await supabase
      .from('categories')
      .insert({ ...values, slug: uniqueSlug(base, rows.map((r) => r.slug)) })
      .select('id')
      .single(),
  )
  return created.id
}

/** Stücke der Kategorie bleiben erhalten, sie sind danach „ohne Kategorie“ */
export async function deleteCategory(id: string) {
  check(await supabase.from('categories').delete().eq('id', id))
}

export async function fetchNewsletter(id: string) {
  return check(await supabase.from('newsletters').select('id, subject, content, sent_at, recipient_count').eq('id', id).single())
}
