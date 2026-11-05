import { describe, expect, it } from 'vitest'
import { centsToInput, parseEuro } from './money'

describe('parseEuro', () => {
  it.each([
    ['12', 1200],
    ['12,5', 1250],
    ['12,50', 1250],
    ['12.50', 1250],
    ['12 €', 1200],
    ['0,99', 99],
  ])('„%s“ → %i Cent', (input, cents) => {
    expect(parseEuro(input)).toBe(cents)
  })

  it.each(['', 'abc', '12,345', '-5', '1.000,00'])('lehnt „%s“ ab', (input) => {
    expect(parseEuro(input)).toBeNull()
  })
})

describe('centsToInput', () => {
  it('zeigt glatte Beträge ohne Nachkommastellen', () => {
    expect(centsToInput(1000)).toBe('10')
    expect(centsToInput(1250)).toBe('12,50')
    expect(centsToInput(null)).toBe('')
  })
})
