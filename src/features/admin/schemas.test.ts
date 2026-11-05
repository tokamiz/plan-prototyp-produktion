import { describe, expect, it } from 'vitest'
import { productSchema, toProductInsert, type ProductFormValues } from './schemas'

const base: ProductFormValues = {
  title: 'Pfanne',
  category_id: '',
  offer_type: 'sale',
  price: '20',
  condition: 'gut',
  era: '',
  description: '',
  story: '',
  status: 'available',
}

describe('productSchema', () => {
  it('verlangt bei Verkauf einen Preis', () => {
    expect(productSchema.safeParse({ ...base, price: '' }).success).toBe(false)
    expect(productSchema.safeParse(base).success).toBe(true)
  })

  it('erlaubt bei Spende einen leeren Richtwert, aber keinen ungültigen', () => {
    expect(productSchema.safeParse({ ...base, offer_type: 'donation', price: '' }).success).toBe(true)
    expect(productSchema.safeParse({ ...base, offer_type: 'donation', price: 'abc' }).success).toBe(false)
  })

  it('braucht einen Titel', () => {
    expect(productSchema.safeParse({ ...base, title: '  ' }).success).toBe(false)
  })
})

describe('toProductInsert', () => {
  it('rechnet Euro in Cent um und leert optionale Felder zu null', () => {
    expect(toProductInsert({ ...base, price: '12,50' })).toMatchObject({ price_cents: 1250, category_id: null, era: null, story: null })
  })

  it('setzt bei Geschenken keinen Preis – auch wenn noch einer im Feld steht', () => {
    expect(toProductInsert({ ...base, offer_type: 'gift', price: '5' }).price_cents).toBeNull()
  })

  it('leerer Richtwert bei Spende wird zu null', () => {
    expect(toProductInsert({ ...base, offer_type: 'donation', price: '' }).price_cents).toBeNull()
  })
})
