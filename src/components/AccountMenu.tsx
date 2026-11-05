import { useEffect, useId, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { useAuth } from '../features/auth/useAuth'
import { initials } from '../lib/initials'

/**
 * Kreis mit Initialen in der Kopfzeile; ein Klick öffnet ein kleines Menü
 * mit „Mein Konto“, „Verwaltung“ (nur Admin) und „Abmelden“ (E74).
 * Schließt bei Klick daneben, mit Escape und nach einer Auswahl.
 */
export function AccountMenu({ onNavigate }: { onNavigate?: () => void }) {
  const { user, profile, isAdmin, signOut } = useAuth()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const menuId = useId()

  // Klick außerhalb oder Escape schließt das Menü
  useEffect(() => {
    if (!open) return
    const onPointer = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false)
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false)
        buttonRef.current?.focus()
      }
    }
    document.addEventListener('pointerdown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  if (!user) return null

  const name = profile?.display_name || ''
  const close = () => {
    setOpen(false)
    onNavigate?.()
  }
  const itemClass = 'block w-full rounded-lg px-3 py-2 text-left text-sm text-ink hover:bg-paper hover:text-accent'

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="true"
        aria-expanded={open}
        aria-controls={menuId}
        aria-label={name ? `Konto-Menü (${name})` : 'Konto-Menü'}
        title={name || user.email}
        className={`flex size-9 shrink-0 items-center justify-center rounded-full bg-accent text-sm font-semibold text-white hover:bg-accent-dark ${
          open ? 'ring-2 ring-accent ring-offset-2 ring-offset-paper' : ''
        }`}
      >
        <span aria-hidden="true">{initials(name, user.email)}</span>
      </button>

      {open && (
        <div
          id={menuId}
          className="absolute right-0 z-20 mt-2 w-60 rounded-xl border border-line bg-card p-2 shadow-lg"
        >
          <div className="border-b border-line px-3 pt-1 pb-2">
            {name && <p className="truncate font-medium">{name}</p>}
            <p className="truncate text-sm text-muted">{user.email}</p>
          </div>
          <nav aria-label="Konto" className="pt-2">
            <Link to="/konto" onClick={close} className={itemClass}>
              Mein Konto
            </Link>
            {isAdmin && (
              <Link to="/admin" onClick={close} className={itemClass}>
                Verwaltung
              </Link>
            )}
            <button
              type="button"
              onClick={async () => {
                close()
                await signOut()
                navigate('/', { replace: true })
              }}
              className={itemClass}
            >
              Abmelden
            </button>
          </nav>
        </div>
      )}
    </div>
  )
}
