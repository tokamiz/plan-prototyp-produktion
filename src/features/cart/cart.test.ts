import { describe, expect, it, vi } from 'vitest'
import { createCartStore } from './cart'

function memoryStorage(initial?: string) {
  const data = new Map<string, string>()
  if (initial !== undefined) data.set('flohmarkt.cart.v1', initial)
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
    data,
  }
}

describe('Warenkorb', () => {
  it('legt Stücke nur einmal in den Korb', () => {
    const store = createCartStore(memoryStorage())
    store.add('a')
    store.add('a')
    store.add('b')
    expect(store.getItems()).toEqual([{ productId: 'a' }, { productId: 'b' }])
  })

  it('entfernt Stücke und leert den Korb', () => {
    const store = createCartStore(memoryStorage())
    store.add('a')
    store.add('b')
    store.remove('a')
    expect(store.getItems()).toEqual([{ productId: 'b' }])
    store.clear()
    expect(store.getItems()).toEqual([])
  })

  it('merkt sich den Wunschbetrag für Spenden', () => {
    const store = createCartStore(memoryStorage())
    store.add('a')
    store.setAmount('a', 1500)
    expect(store.getItems()).toEqual([{ productId: 'a', amountCents: 1500 }])
  })

  it('speichert dauerhaft und lädt beim nächsten Besuch', () => {
    const storage = memoryStorage()
    createCartStore(storage).add('a')
    expect(createCartStore(storage).getItems()).toEqual([{ productId: 'a' }])
  })

  it('übersteht kaputte oder fremde Daten im Speicher', () => {
    expect(createCartStore(memoryStorage('kein json')).getItems()).toEqual([])
    expect(createCartStore(memoryStorage('[{"foo":1},{"productId":"a"}]')).getItems()).toEqual([{ productId: 'a' }])
  })

  it('funktioniert auch ohne Speicher (z. B. gesperrt im privaten Fenster)', () => {
    const store = createCartStore(null)
    store.add('a')
    expect(store.getItems()).toEqual([{ productId: 'a' }])
  })

  it('benachrichtigt die Oberfläche bei Änderungen', () => {
    const store = createCartStore(memoryStorage())
    const listener = vi.fn()
    const unsubscribe = store.subscribe(listener)
    store.add('a')
    unsubscribe()
    store.add('b')
    expect(listener).toHaveBeenCalledTimes(1)
  })
})

describe('Aufräumen gelöschter Stücke', () => {
  it('entfernt nur Stücke, die es nicht mehr gibt, und zählt sie', () => {
    const store = createCartStore(memoryStorage())
    store.add('a')
    store.add('weg')
    store.prune(['a', 'weg'], ['a'])
    expect(store.getItems()).toEqual([{ productId: 'a' }])
    expect(store.getPruned()).toBe(1)
    store.dismissPruned()
    expect(store.getPruned()).toBe(0)
  })

  it('lässt Stücke in Ruhe, die erst nach der Abfrage in den Korb kamen', () => {
    const store = createCartStore(memoryStorage())
    store.add('a')
    store.add('neu')
    store.prune(['a'], ['a'])
    expect(store.getItems()).toHaveLength(2)
  })
})
