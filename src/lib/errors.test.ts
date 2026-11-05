import { describe, expect, it } from 'vitest'
import { errorDetails, errorKey, errorMessage } from './errors'

describe('errorMessage', () => {
  it('übersetzt Login-Fehler von Supabase', () => {
    expect(errorMessage({ code: 'invalid_credentials', message: 'Invalid login credentials' })).toMatch(/falsch/)
  })

  it('übersetzt Fehler aus unseren Datenbank-Funktionen', () => {
    expect(errorMessage({ message: 'gift_limit_exceeded', details: '3' })).toMatch(/höchstens 3 Geschenke/)
  })

  it('hat einen freundlichen Standardtext für alles andere', () => {
    expect(errorMessage(new Error('boom'))).toMatch(/schiefgelaufen/)
    expect(errorMessage(null)).toMatch(/schiefgelaufen/)
  })
})

describe('errorKey und errorDetails', () => {
  it('liefert Kennung und betroffene Stücke', () => {
    const error = { message: 'product_unavailable', details: 'a,b' }
    expect(errorKey(error)).toBe('product_unavailable')
    expect(errorDetails(error)).toEqual(['a', 'b'])
    expect(errorKey(new Error('x'))).toBeNull()
  })
})
