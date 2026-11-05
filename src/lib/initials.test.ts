import { describe, expect, it } from 'vitest'
import { initials } from './initials'

describe('initials', () => {
  it.each([
    ['Erika Muster', 'EM'],
    ['anna-lena von Berg', 'AB'],
    ['Familie', 'F'],
    ['  Özlem   Yıldız ', 'ÖY'],
    ['(Oma) Hilde', 'OH'],
  ])('„%s“ → %s', (name, expected) => {
    expect(initials(name)).toBe(expected)
  })

  it('nimmt ohne Namen den ersten Buchstaben der E-Mail', () => {
    expect(initials('', 'kunde@example.com')).toBe('K')
    expect(initials(null, null)).toBe('?')
  })
})
