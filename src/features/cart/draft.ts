import { useSyncExternalStore } from 'react'

/**
 * Angaben zur Anfrage, die man im Korb macht (Spenden-Empfänger, Nachricht, Telefon).
 * Wie der Korb im Browser gespeichert, damit sie Login, Registrierung und
 * Seitenwechsel überstehen. Nach dem Absenden wird der Entwurf geleert.
 */
export interface RequestDraft {
  recipientId: string | null
  message: string
  phone: string
}

const STORAGE_KEY = 'flohmarkt.request-draft.v1'
const EMPTY: RequestDraft = { recipientId: null, message: '', phone: '' }

export function createDraftStore(storage: Pick<Storage, 'getItem' | 'setItem'> | null) {
  let draft: RequestDraft = read()
  const listeners = new Set<() => void>()

  function read(): RequestDraft {
    try {
      const parsed = JSON.parse(storage?.getItem(STORAGE_KEY) ?? 'null')
      return {
        recipientId: typeof parsed?.recipientId === 'string' ? parsed.recipientId : null,
        message: typeof parsed?.message === 'string' ? parsed.message.slice(0, 2000) : '',
        phone: typeof parsed?.phone === 'string' ? parsed.phone.slice(0, 40) : '',
      }
    } catch {
      return EMPTY
    }
  }

  function write(next: RequestDraft) {
    draft = next
    try {
      storage?.setItem(STORAGE_KEY, JSON.stringify(next))
    } catch {
      // Speicher gesperrt: Entwurf gilt nur bis zum Neuladen
    }
    listeners.forEach((listener) => listener())
  }

  return {
    get: () => draft,
    update: (patch: Partial<RequestDraft>) => write({ ...draft, ...patch }),
    clear: () => write(EMPTY),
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

export const requestDraft = createDraftStore(safeLocalStorage())

export function useRequestDraft(): RequestDraft {
  return useSyncExternalStore(requestDraft.subscribe, requestDraft.get, requestDraft.get)
}
