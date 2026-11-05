import { describe, expect, it } from 'vitest'
import { createDraftStore } from './draft'

function memoryStorage() {
  const data = new Map<string, string>()
  return { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v) }
}

describe('Entwurf der Anfrage', () => {
  it('übersteht ein Neuladen (z. B. nach Login oder Registrierung)', () => {
    const storage = memoryStorage()
    createDraftStore(storage).update({ recipientId: 'r1', message: 'Samstag?' })
    expect(createDraftStore(storage).get()).toEqual({ recipientId: 'r1', message: 'Samstag?', phone: '' })
  })

  it('wird nach dem Absenden geleert', () => {
    const store = createDraftStore(memoryStorage())
    store.update({ recipientId: 'r1', phone: '0123' })
    store.clear()
    expect(store.get()).toEqual({ recipientId: null, message: '', phone: '' })
  })
})
