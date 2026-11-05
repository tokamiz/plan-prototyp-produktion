import type { OfferType, ProductStatus } from '../../lib/types'
import type { CartItem } from './cart'

/** Höchstens so viele offene Geschenk-Anfragen pro Person (gleicher Wert wie gift_limit() in der Datenbank) */
export const GIFT_LIMIT = 3

/** Abholfrist in Tagen (gleicher Wert wie pickup_days() in der Datenbank) */
export const PICKUP_DAYS = 10

interface CartProductLike {
  id: string
  offer_type: OfferType
  status: ProductStatus
  price_cents: number | null
}

export interface RequestCheck {
  /** Positionen für request_order */
  items: { product_id: string; amount_cents?: number }[]
  /** Stücke, die nicht mehr verfügbar sind */
  unavailable: string[]
  /** Spenden-Stücke ohne gültigen Betrag */
  missingAmounts: string[]
  hasDonations: boolean
  giftCount: number
}

/**
 * Bereitet die Anfrage aus Korb und aktuellen Produktdaten vor und sammelt,
 * was noch fehlt. Die Datenbank prüft alles noch einmal (request_order);
 * diese Prüfung dient nur dazu, Fehler schon vor dem Absenden zu zeigen.
 */
export function checkRequest(cartItems: CartItem[], products: CartProductLike[]): RequestCheck {
  const result: RequestCheck = { items: [], unavailable: [], missingAmounts: [], hasDonations: false, giftCount: 0 }

  for (const item of cartItems) {
    const product = products.find((p) => p.id === item.productId)
    if (!product) continue

    if (product.status !== 'available') {
      result.unavailable.push(product.id)
      continue
    }

    if (product.offer_type === 'donation') {
      result.hasDonations = true
      // Ohne eigene Eingabe gilt der Richtwert
      const amount = item.amountCents ?? product.price_cents ?? 0
      if (amount <= 0) result.missingAmounts.push(product.id)
      result.items.push({ product_id: product.id, amount_cents: amount })
    } else {
      if (product.offer_type === 'gift') result.giftCount++
      result.items.push({ product_id: product.id })
    }
  }

  return result
}
