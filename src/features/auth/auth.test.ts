import { describe, expect, it } from 'vitest'
import { registerSchema } from './schemas'
import { safeRedirect } from './useAuth'

describe('safeRedirect', () => {
  it('erlaubt Pfade innerhalb der Seite', () => {
    expect(safeRedirect('/korb')).toBe('/korb')
    expect(safeRedirect('/stuecke?art=geschenk')).toBe('/stuecke?art=geschenk')
  })

  it('verhindert Weiterleitung auf fremde Seiten', () => {
    expect(safeRedirect('https://boese.example')).toBe('/konto')
    expect(safeRedirect('//boese.example')).toBe('/konto')
    expect(safeRedirect('/\\boese.example')).toBe('/konto')
    expect(safeRedirect(null)).toBe('/konto')
  })
})

describe('registerSchema', () => {
  const valid = { displayName: 'Erika', email: 'erika@example.com', password: 'geheim123', passwordRepeat: 'geheim123' }

  it('akzeptiert gültige Eingaben', () => {
    expect(registerSchema.safeParse(valid).success).toBe(true)
  })

  it('verlangt mindestens 8 Zeichen und gleiche Passwörter', () => {
    expect(registerSchema.safeParse({ ...valid, password: 'kurz', passwordRepeat: 'kurz' }).success).toBe(false)
    const result = registerSchema.safeParse({ ...valid, passwordRepeat: 'anders123' })
    expect(result.error?.issues[0].path).toEqual(['passwordRepeat'])
  })

  it('prüft die E-Mail-Adresse', () => {
    expect(registerSchema.safeParse({ ...valid, email: 'keine-mail' }).success).toBe(false)
  })
})
