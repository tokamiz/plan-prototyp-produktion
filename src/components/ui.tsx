import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { OFFER_LABELS, STATUS_LABELS } from '../lib/format'
import { buttonClass } from './buttonClass'
import type { OfferType, ProductStatus } from '../lib/types'

/** Kleine, wiederverwendbare Bausteine der Oberfläche */

export function Container({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`mx-auto w-full max-w-6xl px-4 sm:px-6 ${className}`}>{children}</div>
}

export function PageTitle({ children, lead }: { children: ReactNode; lead?: ReactNode }) {
  return (
    <header className="mb-8">
      <h1 className="text-3xl font-semibold sm:text-4xl">{children}</h1>
      {lead && <p className="mt-2 max-w-2xl text-muted">{lead}</p>}
    </header>
  )
}

const OFFER_STYLES: Record<OfferType, string> = {
  sale: 'bg-sale-soft text-sale',
  donation: 'bg-donation-soft text-donation',
  gift: 'bg-gift-soft text-gift',
}

export function OfferBadge({ offer }: { offer: OfferType }) {
  return (
    <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${OFFER_STYLES[offer]}`}>
      {OFFER_LABELS[offer]}
    </span>
  )
}

export function StatusBadge({ status }: { status: ProductStatus }) {
  if (status === 'available') return null
  const style = status === 'reserved' ? 'bg-amber-100 text-amber-900' : 'bg-stone-200 text-stone-700'
  return (
    <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${style}`}>
      {STATUS_LABELS[status]}
    </span>
  )
}

export function Spinner({ label = 'Wird geladen …' }: { label?: string }) {
  return (
    <div role="status" className="flex items-center gap-3 py-12 text-muted">
      <span className="size-5 animate-spin rounded-full border-2 border-line border-t-accent" />
      {label}
    </div>
  )
}

export function ErrorMessage({ error, retry }: { error: unknown; retry?: () => void }) {
  console.error(error)
  return (
    <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4 text-red-900">
      <p className="font-medium">Da ist etwas schiefgelaufen.</p>
      <p className="mt-1 text-sm">Bitte versuche es gleich noch einmal.</p>
      {retry && (
        <button onClick={retry} className="mt-3 text-sm font-medium underline">
          Erneut versuchen
        </button>
      )}
    </div>
  )
}

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="rounded-xl border border-dashed border-line p-10 text-center">
      <p className="font-display text-xl">{title}</p>
      {children && <div className="mt-2 text-muted">{children}</div>}
    </div>
  )
}

export function ButtonLink({
  to,
  children,
  variant = 'primary',
}: {
  to: string
  children: ReactNode
  variant?: 'primary' | 'secondary'
}) {
  return (
    <Link to={to} className={buttonClass(variant)}>
      {children}
    </Link>
  )
}
