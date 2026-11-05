import type { OfferType } from '../../lib/types'

/**
 * Suche, Filter und Sortierung der Übersicht /stuecke.
 * Alles steht in der Adresszeile (E37), z. B.
 *   /stuecke?suche=tasse&kategorie=geschirr&art=geschenk&vergeben=ja&sortierung=preis-auf
 * Dokumentation: docs/08-seiten.md
 */

export const SORT_OPTIONS = {
  neueste: 'Neueste zuerst',
  'preis-auf': 'Preis aufsteigend',
  'preis-ab': 'Preis absteigend',
  name: 'Name A–Z',
} as const

export type SortKey = keyof typeof SORT_OPTIONS

/** Deutsche Namen in der Adresszeile ↔ Werte in der Datenbank */
const OFFER_PARAMS: Record<string, OfferType> = {
  verkauf: 'sale',
  spende: 'donation',
  geschenk: 'gift',
}

export interface ProductFilters {
  search: string
  category: string | null
  offer: OfferType | null
  showGiven: boolean
  sort: SortKey
}

export const DEFAULT_FILTERS: ProductFilters = {
  search: '',
  category: null,
  offer: null,
  showGiven: false,
  sort: 'neueste',
}

/** Liest die Filter aus der Adresszeile. Ungültige Werte werden ignoriert. */
export function parseFilters(params: URLSearchParams): ProductFilters {
  const sort = params.get('sortierung')
  const category = params.get('kategorie')
  return {
    // Nicht trimmen: Beim Tippen muss ein Leerzeichen zwischen zwei Wörtern stehen bleiben
    search: (params.get('suche') ?? '').slice(0, 100),
    category: category && /^[a-z0-9-]+$/.test(category) ? category : null,
    offer: OFFER_PARAMS[params.get('art') ?? ''] ?? null,
    showGiven: params.get('vergeben') === 'ja',
    sort: sort && sort in SORT_OPTIONS ? (sort as SortKey) : 'neueste',
  }
}

/** Schreibt die Filter in die Adresszeile. Standardwerte werden weggelassen. */
export function filtersToParams(filters: ProductFilters): URLSearchParams {
  const params = new URLSearchParams()
  if (filters.search.trim()) params.set('suche', filters.search)
  if (filters.category) params.set('kategorie', filters.category)
  if (filters.offer) params.set('art', offerToParam(filters.offer))
  if (filters.showGiven) params.set('vergeben', 'ja')
  if (filters.sort !== 'neueste') params.set('sortierung', filters.sort)
  return params
}

export function offerToParam(offer: OfferType): string {
  return Object.entries(OFFER_PARAMS).find(([, value]) => value === offer)![0]
}

export function hasActiveFilters(filters: ProductFilters): boolean {
  return filtersToParams({ ...filters, sort: 'neueste' }).size > 0
}

/**
 * Entfernt Zeichen, die in der Filtersprache der Datenbank-API (PostgREST)
 * eine Sonderbedeutung haben. Für eine Flohmarkt-Suche werden sie nicht gebraucht.
 */
export function sanitizeSearch(search: string): string {
  return search.replace(/[%_*\\,()"'.:]/g, ' ').replace(/\s+/g, ' ').trim()
}
