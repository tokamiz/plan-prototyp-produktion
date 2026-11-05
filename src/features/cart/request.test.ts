import { describe, expect, it } from 'vitest'
import { checkRequest } from './request'

const product = (id: string, offer_type: 'sale' | 'donation' | 'gift', extra: Partial<{ status: 'available' | 'reserved' | 'given'; price_cents: number | null }> = {}) => ({
  id,
  offer_type,
  status: 'available' as const,
  price_cents: offer_type === 'sale' ? 1000 : null,
  ...extra,
})

describe('checkRequest', () => {
  it('bereitet Verkauf, Spende und Geschenk für request_order vor', () => {
    const check = checkRequest(
      [{ productId: 's' }, { productId: 'd', amountCents: 500 }, { productId: 'g' }],
      [product('s', 'sale'), product('d', 'donation'), product('g', 'gift')],
    )
    expect(check.items).toEqual([{ product_id: 's' }, { product_id: 'd', amount_cents: 500 }, { product_id: 'g' }])
    expect(check.hasDonations).toBe(true)
    expect(check.giftCount).toBe(1)
    expect(check.missingAmounts).toEqual([])
  })

  it('nimmt bei Spenden ohne Eingabe den Richtwert', () => {
    const check = checkRequest([{ productId: 'd' }], [product('d', 'donation', { price_cents: 1000 })])
    expect(check.items).toEqual([{ product_id: 'd', amount_cents: 1000 }])
  })

  it('meldet Spenden ohne Betrag (kein Richtwert oder Feld geleert)', () => {
    const check = checkRequest(
      [{ productId: 'a' }, { productId: 'b', amountCents: 0 }],
      [product('a', 'donation'), product('b', 'donation', { price_cents: 1000 })],
    )
    expect(check.missingAmounts).toEqual(['a', 'b'])
  })

  it('meldet nicht mehr verfügbare Stücke und lässt sie weg', () => {
    const check = checkRequest([{ productId: 'r' }], [product('r', 'sale', { status: 'reserved' })])
    expect(check.unavailable).toEqual(['r'])
    expect(check.items).toEqual([])
  })

  it('ignoriert Stücke, die es nicht mehr gibt', () => {
    expect(checkRequest([{ productId: 'weg' }], []).items).toEqual([])
  })
})
