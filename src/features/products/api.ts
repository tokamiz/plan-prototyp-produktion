import { queryOptions } from '@tanstack/react-query'
import { supabase } from '../../lib/supabase'
import type { WaitlistLevel } from '../../lib/types'
import { sanitizeSearch, type ProductFilters } from './filters'

const LIST_FIELDS =
  'id, slug, title, offer_type, price_cents, status, created_at, images:product_images(path, alt, sort_order)'

export type ProductListItem = Awaited<ReturnType<typeof fetchProducts>>[number]
export type ProductDetail = NonNullable<Awaited<ReturnType<typeof fetchProduct>>>
export type CartProduct = Awaited<ReturnType<typeof fetchProductsByIds>>[number]

export async function fetchProducts(filters: ProductFilters, limit = 200) {
  // Bei Kategorie-Filter wird die Kategorie per inner join verknüpft und gefiltert
  const select = filters.category
    ? `${LIST_FIELDS}, category:categories!inner(slug, name)`
    : `${LIST_FIELDS}, category:categories(slug, name)`

  let query = supabase.from('products').select(select).limit(limit)

  if (filters.category) query = query.eq('category.slug', filters.category)
  if (filters.offer) query = query.eq('offer_type', filters.offer)
  if (!filters.showGiven) query = query.in('status', ['available', 'reserved'])

  // Jedes Wort muss in Titel oder Beschreibung vorkommen: „märchen buch“ findet „Märchenbuch“
  for (const word of sanitizeSearch(filters.search).split(' ').filter(Boolean).slice(0, 5)) {
    query = query.or(`title.ilike.*${word}*,description.ilike.*${word}*`)
  }

  switch (filters.sort) {
    case 'preis-auf':
      query = query.order('sort_price_cents').order('created_at', { ascending: false })
      break
    case 'preis-ab':
      query = query.order('sort_price_cents', { ascending: false }).order('created_at', { ascending: false })
      break
    case 'name':
      query = query.order('title')
      break
    default:
      query = query.order('created_at', { ascending: false })
  }

  // Der select-Text wird zur Laufzeit gewählt, daher Typ hier ausdrücklich angeben
  const { data, error } = await query.overrideTypes<ProductRow[], { merge: false }>()
  if (error) throw error
  return data.map(sortImages)
}

export async function fetchProduct(slug: string) {
  const { data, error } = await supabase
    .from('products')
    .select(
      'id, slug, title, description, story, condition, era, offer_type, price_cents, status, created_at, category:categories(slug, name), images:product_images(path, alt, sort_order)',
    )
    .eq('slug', slug)
    .maybeSingle()
  if (error) throw error
  return data ? sortImages(data) : null
}

export async function fetchCategories() {
  const { data, error } = await supabase
    .from('categories')
    .select('id, slug, name, sort_order')
    .order('sort_order')
  if (error) throw error
  return data
}

export async function fetchWaitlistLevel(productId: string): Promise<WaitlistLevel> {
  const { data, error } = await supabase.rpc('waitlist_level', { p_product_id: productId })
  if (error) throw error
  return data as WaitlistLevel
}

// ---------------------------------------------------------------- Abfragen für TanStack Query

export const productsQuery = (filters: ProductFilters, limit?: number) =>
  queryOptions({
    queryKey: ['products', filters, limit],
    queryFn: () => fetchProducts(filters, limit),
  })

export const productQuery = (slug: string) =>
  queryOptions({ queryKey: ['product', slug], queryFn: () => fetchProduct(slug) })

export const categoriesQuery = () =>
  queryOptions({ queryKey: ['categories'], queryFn: fetchCategories, staleTime: 10 * 60_000 })

export const waitlistLevelQuery = (productId: string) =>
  queryOptions({
    queryKey: ['waitlist-level', productId],
    queryFn: () => fetchWaitlistLevel(productId),
  })

// ---------------------------------------------------------------- Hilfsfunktionen

type ImageRow = { path: string; alt: string; sort_order: number }

type ProductRow = {
  id: string
  slug: string
  title: string
  offer_type: 'sale' | 'donation' | 'gift'
  price_cents: number | null
  status: 'available' | 'reserved' | 'given'
  created_at: string
  images: ImageRow[]
  category: { slug: string; name: string } | null
}

function sortImages<T extends { images: ImageRow[] }>(product: T): T {
  return { ...product, images: [...product.images].sort((a, b) => a.sort_order - b.sort_order) }
}

/** Für die Korbseite: aktuelle Daten zu den Stücken im Korb */
export async function fetchProductsByIds(ids: string[]) {
  if (ids.length === 0) return []
  const { data, error } = await supabase
    .from('products')
    .select('id, slug, title, offer_type, price_cents, status, images:product_images(path, alt, sort_order)')
    .in('id', ids)
  if (error) throw error
  return data.map(sortImages)
}

export const productsByIdsQuery = (ids: string[]) =>
  queryOptions({
    queryKey: ['products-by-ids', [...ids].sort()],
    queryFn: () => fetchProductsByIds(ids),
  })
