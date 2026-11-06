import { useState, type ReactNode } from 'react'

/**
 * Knopf mit Rückfrage direkt auf der Seite (E75).
 * Ersetzt window.confirm(): Das Browser-Fenster wird in manchen Umgebungen
 * (z. B. Vorschau in VS Code, gesperrte Dialoge) stillschweigend unterdrückt –
 * dann passierte beim Klick einfach nichts.
 */
export function ConfirmButton({
  children,
  question,
  confirmLabel,
  onConfirm,
  className = '',
  disabled = false,
  danger = false,
}: {
  children: ReactNode
  question: ReactNode
  confirmLabel: string
  onConfirm: () => void
  className?: string
  disabled?: boolean
  /** rot für Löschen, Stornieren */
  danger?: boolean
}) {
  const [asking, setAsking] = useState(false)

  if (asking) {
    return (
      <ConfirmBox
        question={question}
        confirmLabel={confirmLabel}
        danger={danger}
        onConfirm={() => {
          setAsking(false)
          onConfirm()
        }}
        onCancel={() => setAsking(false)}
      />
    )
  }
  return (
    <button type="button" disabled={disabled} onClick={() => setAsking(true)} className={className}>
      {children}
    </button>
  )
}

/** Die Rückfrage selbst – auch einzeln nutzbar (z. B. vor dem Absenden eines Formulars) */
export function ConfirmBox({
  question,
  confirmLabel,
  onConfirm,
  onCancel,
  danger = false,
  busy = false,
}: {
  question: ReactNode
  confirmLabel: string
  onConfirm: () => void
  onCancel: () => void
  danger?: boolean
  busy?: boolean
}) {
  return (
    <div
      role="alertdialog"
      aria-live="assertive"
      className={`inline-flex flex-wrap items-center gap-2 rounded-lg border p-2 text-sm ${
        danger ? 'border-red-200 bg-red-50 text-red-950' : 'border-accent/30 bg-sale-soft/60 text-ink'
      }`}
    >
      <span className="px-1">{question}</span>
      <button
        type="button"
        autoFocus
        disabled={busy}
        onClick={onConfirm}
        className={`rounded-full px-3 py-1.5 font-medium text-white disabled:opacity-50 ${
          danger ? 'bg-red-700 hover:bg-red-800' : 'bg-accent hover:bg-accent-dark'
        }`}
      >
        {confirmLabel}
      </button>
      <button type="button" disabled={busy} onClick={onCancel} className="rounded-full px-3 py-1.5 text-muted hover:text-ink">
        Abbrechen
      </button>
    </div>
  )
}
