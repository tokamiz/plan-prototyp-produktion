import { useSyncExternalStore } from 'react'

/**
 * Warenkorb im Browser (localStorage, E15).
 * Gespeichert werden nur IDs und ggf. der Wunschbetrag für Spenden.
 * Titel, Preise und Status lädt die Korbseite immer frisch aus der Datenbank.
 */

export interface CartItem {
  productId: string
  /** Nur bei Spenden-Stücken: Wunschbetrag in Cent. Fehlt er, gilt der Richtwert; 0 = Feld geleert */
  amountCents?: number
}

const STORAGE_KEY = 'flohmarkt.cart.v1'

export function createCartStore(storage: Pick<Storage, 'getItem' | 'setItem'> | null) {
  let items: CartItem[] = read()
  const listeners = new Set<() => void>()

  function read(): CartItem[] {
    try {
      const parsed: unknown = JSON.parse(storage?.getItem(STORAGE_KEY) ?? '[]')
      return Array.isArray(parsed)
        ? parsed.filter((i): i is CartItem => typeof i?.productId === 'string')
        : []
    } catch {
      return []
    }
  }

  function write(next: CartItem[]) {
    items = next
    try {
      storage?.setItem(STORAGE_KEY, JSON.stringify(next))
    } catch {
      // Speicher voll oder gesperrt (z. B. privates Fenster): Korb gilt dann nur bis zum Neuladen
    }
    listeners.forEach((listener) => listener())
  }

  return {
    getItems: () => items,
    has: (productId: string) => items.some((i) => i.productId === productId),
    add(productId: string) {
      if (!items.some((i) => i.productId === productId)) write([...items, { productId }])
    },
    remove(productId: string) {
      write(items.filter((i) => i.productId !== productId))
    },
    setAmount(productId: string, amountCents: number | undefined) {
      write(items.map((i) => (i.productId === productId ? { ...i, amountCents } : i)))
    },
    clear() {
      write([])
    },
    /** Änderungen aus anderen Tabs übernehmen */
    reload() {
      items = read()
      listeners.forEach((listener) => listener())
    },
    subscribe(listener: () => void) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
  }
}

function safeLocalStorage(): Storage | null {
  try {
    return typeof window === 'undefined' ? null : window.localStorage
  } catch {
    return null
  }
}

export const cart = createCartStore(safeLocalStorage())

if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    if (event.key === STORAGE_KEY) cart.reload()
  })
}

export function useCart(): CartItem[] {
  return useSyncExternalStore(cart.subscribe, cart.getItems, cart.getItems)
}
