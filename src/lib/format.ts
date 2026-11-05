import type { OfferType, ProductCondition, ProductStatus, WaitlistLevel } from './types'

const euro = new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' })
const date = new Intl.DateTimeFormat('de-DE', { day: 'numeric', month: 'long', year: 'numeric' })

/** 2500 → „25,00 €“ */
export function formatPrice(cents: number): string {
  return euro.format(cents / 100)
}

export function formatDate(iso: string): string {
  return date.format(new Date(iso))
}

export const OFFER_LABELS: Record<OfferType, string> = {
  sale: 'Verkauf',
  donation: 'Gegen Spende',
  gift: 'Geschenk',
}

export const STATUS_LABELS: Record<ProductStatus, string> = {
  available: 'Verfügbar',
  reserved: 'Reserviert',
  given: 'Vergeben',
}

export const CONDITION_LABELS: Record<ProductCondition, string> = {
  wie_neu: 'Wie neu',
  gut: 'Gut',
  gebraucht: 'Gebraucht',
  mit_maengeln: 'Mit Mängeln',
}

export const WAITLIST_LABELS: Record<WaitlistLevel, string> = {
  none: 'Du wärst die erste Person auf der Warteliste.',
  some: 'Es warten bereits Personen darauf.',
  many: 'Mehr als 3 Personen warten darauf.',
}

/** Preisangabe je nach Angebotsart, z. B. „25,00 €“, „Gegen Spende (Richtwert 10,00 €)“, „Zu verschenken“ */
export function offerPriceText(offerType: OfferType, priceCents: number | null): string {
  switch (offerType) {
    case 'sale':
      return priceCents ? formatPrice(priceCents) : 'Preis auf Anfrage'
    case 'donation':
      return priceCents ? `Gegen Spende (Richtwert ${formatPrice(priceCents)})` : 'Gegen Spende'
    case 'gift':
      return 'Zu verschenken'
  }
}

export const ORDER_STATUS_LABELS: Record<'requested' | 'confirmed' | 'cancelled' | 'completed', string> = {
  requested: 'Angefragt',
  confirmed: 'Bestätigt',
  cancelled: 'Storniert',
  completed: 'Abgeholt',
}
