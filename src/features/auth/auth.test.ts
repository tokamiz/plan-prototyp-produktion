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
  const valid = { displayName: 'Erika', email: 'erika@example.com', password: 'Geheim12!', passwordRepeat: 'Geheim12!', newsletter: false }

  it('akzeptiert gültige Eingaben', () => {
    expect(registerSchema.safeParse(valid).success).toBe(true)
  })

  it('verlangt mindestens 8 Zeichen und gleiche Passwörter', () => {
    expect(registerSchema.safeParse({ ...valid, password: 'kurz', passwordRepeat: 'kurz' }).success).toBe(false)
    const result = registerSchema.safeParse({ ...valid, passwordRepeat: 'Anders12!' })
    expect(result.error?.issues[0].path).toEqual(['passwordRepeat'])
  })

  it('prüft die E-Mail-Adresse', () => {
    expect(registerSchema.safeParse({ ...valid, email: 'keine-mail' }).success).toBe(false)
  })
})

describe('Passwort-Regeln', () => {
  const valid = { displayName: 'Erika', email: 'erika@example.com', newsletter: false }
  const check = (password: string) => registerSchema.safeParse({ ...valid, password, passwordRepeat: password })

  it('akzeptiert ein Passwort mit allen Bestandteilen', () => {
    expect(check('Flohmarkt1!').success).toBe(true)
  })

  it.each([
    ['flohmarkt1!', 'Großbuchstabe'],
    ['FLOHMARKT1!', 'Kleinbuchstabe'],
    ['Flohmarkt!!', 'Zahl'],
    ['Flohmarkt12', 'Sonderzeichen'],
    ['Fl1!', 'Mindestens 8'],
  ])('„%s“ wird abgelehnt (fehlt: %s)', (password, missing) => {
    const result = check(password)
    expect(result.success).toBe(false)
    expect(result.error?.issues[0].message).toContain(missing)
  })

  it('zählt nur die Zeichen, die auch Supabase zählt (Umlaute und € nicht)', () => {
    expect(check('ÖLWANNE1!').success).toBe(false) // kein a–z
    expect(check('Flohmarkt1€').success).toBe(false) // € ist für Supabase kein Sonderzeichen
  })
})
