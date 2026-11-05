import { describe, expect, it } from 'vitest'
import { DEFAULT_FILTERS, filtersToParams, hasActiveFilters, parseFilters, sanitizeSearch } from './filters'

const parse = (query: string) => parseFilters(new URLSearchParams(query))

describe('parseFilters', () => {
  it('liefert Standardwerte ohne Parameter', () => {
    expect(parse('')).toEqual(DEFAULT_FILTERS)
  })

  it('liest alle Parameter aus der Adresszeile', () => {
    expect(parse('suche=tasse&kategorie=geschirr&art=geschenk&vergeben=ja&sortierung=preis-auf')).toEqual({
      search: 'tasse',
      category: 'geschirr',
      offer: 'gift',
      showGiven: true,
      sort: 'preis-auf',
    })
  })

  it('ignoriert ungültige Werte', () => {
    expect(parse('art=tausch&sortierung=zufall&kategorie=<script>&vergeben=vielleicht')).toEqual(DEFAULT_FILTERS)
  })

  it('kürzt sehr lange Suchbegriffe', () => {
    expect(parse(`suche=${'a'.repeat(500)}`).search).toHaveLength(100)
  })
})

describe('filtersToParams', () => {
  it('lässt Standardwerte weg, damit Links kurz bleiben', () => {
    expect(filtersToParams(DEFAULT_FILTERS).toString()).toBe('')
  })

  it('ist die Umkehrung von parseFilters', () => {
    const query = 'suche=buch&kategorie=buecher&art=spende&vergeben=ja&sortierung=name'
    expect(filtersToParams(parse(query)).toString()).toBe(query)
  })
})

describe('hasActiveFilters', () => {
  it('zählt die Sortierung nicht als Filter', () => {
    expect(hasActiveFilters({ ...DEFAULT_FILTERS, sort: 'preis-ab' })).toBe(false)
    expect(hasActiveFilters({ ...DEFAULT_FILTERS, offer: 'gift' })).toBe(true)
  })
})

describe('sanitizeSearch', () => {
  it('entfernt Zeichen mit Sonderbedeutung für die Datenbank-API', () => {
    expect(sanitizeSearch('tasse,status.eq.given)')).toBe('tasse status eq given')
    expect(sanitizeSearch('100% *Porzellan*')).toBe('100 Porzellan')
  })

  it('behält Umlaute und Leerzeichen', () => {
    expect(sanitizeSearch('  Märchen  Buch ')).toBe('Märchen Buch')
  })
})

describe('Suche beim Tippen', () => {
  it('behält Leerzeichen, damit man mehrere Wörter tippen kann', () => {
    expect(parse('suche=m%C3%A4rchen%20').search).toBe('märchen ')
  })

  it('schreibt reine Leerzeichen nicht in die Adresszeile', () => {
    expect(filtersToParams({ ...DEFAULT_FILTERS, search: '   ' }).toString()).toBe('')
  })
})
