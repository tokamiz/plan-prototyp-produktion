import { describe, expect, it } from 'vitest'
import { formatPrice, offerPriceText } from './format'

// Intl verwendet ein geschütztes Leerzeichen vor dem €-Zeichen
const nbsp = (text: string) => text.replace(/ /g, ' ')

describe('formatPrice', () => {
  it('formatiert Cent als Euro', () => {
    expect(formatPrice(2500)).toBe(nbsp('25,00 €'))
    expect(formatPrice(199)).toBe(nbsp('1,99 €'))
  })
})

describe('offerPriceText', () => {
  it('zeigt den Preis bei Verkauf', () => {
    expect(offerPriceText('sale', 3500)).toBe(nbsp('35,00 €'))
  })

  it('zeigt den Richtwert bei Spende, falls vorhanden', () => {
    expect(offerPriceText('donation', 1000)).toBe(`Gegen Spende (Richtwert ${nbsp('10,00 €')})`)
    expect(offerPriceText('donation', null)).toBe('Gegen Spende')
  })

  it('zeigt „Zu verschenken“ bei Geschenken', () => {
    expect(offerPriceText('gift', null)).toBe('Zu verschenken')
  })
})
