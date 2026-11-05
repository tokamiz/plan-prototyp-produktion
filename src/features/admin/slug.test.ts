import { describe, expect, it } from 'vitest'
import { slugify, uniqueSlug } from './slug'

describe('slugify', () => {
  it.each([
    ['Märchenbuch mit Illustrationen', 'maerchenbuch-mit-illustrationen'],
    ['Kaffeeservice mit Goldrand, 12 Teile', 'kaffeeservice-mit-goldrand-12-teile'],
    ['Große Schüssel – weiß', 'grosse-schuessel-weiss'],
    ['Crème brûlée Förmchen', 'creme-brulee-foermchen'],
    ['  !!!  ', 'eintrag'],
  ])('„%s“ → %s', (title, slug) => {
    expect(slugify(title)).toBe(slug)
  })

  it('passt zur Prüfregel der Datenbank', () => {
    expect(slugify('Ä--Ö  Ü')).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/)
  })
})

describe('uniqueSlug', () => {
  it('hängt eine Zahl an, wenn der Slug vergeben ist', () => {
    expect(uniqueSlug('tasse', [])).toBe('tasse')
    expect(uniqueSlug('tasse', ['tasse', 'tasse-2'])).toBe('tasse-3')
  })
})
