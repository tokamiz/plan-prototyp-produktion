import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Link } from 'react-router'
import { buttonClass } from '../../components/classes'
import { ConfirmButton } from '../../components/ConfirmButton'
import { FormError } from '../../components/form'
import { EmptyState, ErrorMessage, OfferBadge, Spinner } from '../../components/ui'
import { extendPickup, fetchAdminOrders, setOrderStatus, type AdminOrder, type OrderStatus } from '../../features/admin/api'
import { errorMessage } from '../../lib/errors'
import { ORDER_STATUS_LABELS, formatDate, formatPrice } from '../../lib/format'

const FILTERS = {
  offen: { label: 'Offen', statuses: ['requested', 'confirmed'] },
  abgeholt: { label: 'Abgeholt', statuses: ['completed'] },
  storniert: { label: 'Storniert', statuses: ['cancelled'] },
  alle: { label: 'Alle', statuses: ['requested', 'confirmed', 'completed', 'cancelled'] },
} satisfies Record<string, { label: string; statuses: OrderStatus[] }>

const DAY = 24 * 60 * 60 * 1000

export function AdminOrdersPage() {
  const orders = useQuery({ queryKey: ['admin', 'orders'], queryFn: fetchAdminOrders })
  const [filter, setFilter] = useState<keyof typeof FILTERS>('offen')
  // Zeitpunkt beim Öffnen der Seite, für „läuft bald ab“
  const [now] = useState(() => Date.now())

  if (orders.isPending) return <Spinner />
  if (orders.isError) return <ErrorMessage error={orders.error} retry={() => orders.refetch()} />

  const statuses: OrderStatus[] = FILTERS[filter].statuses
  const list = orders.data
    .filter((o) => statuses.includes(o.status))
    // Offene: dringendste Frist zuerst
    .sort((a, b) => (filter === 'offen' ? Date.parse(a.pickup_until) - Date.parse(b.pickup_until) : 0))

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Anfragen filtern">
        {Object.entries(FILTERS).map(([key, f]) => {
          const n = orders.data.filter((o) => (f.statuses as OrderStatus[]).includes(o.status)).length
          return (
            <button
              key={key}
              role="tab"
              aria-selected={filter === key}
              onClick={() => setFilter(key as keyof typeof FILTERS)}
              className={`rounded-full px-3 py-1.5 text-sm font-medium ${filter === key ? 'bg-accent text-white' : 'bg-card text-ink hover:text-accent'}`}
            >
              {f.label} ({n})
            </button>
          )
        })}
      </div>
      {list.length === 0 ? (
        <EmptyState title="Keine Anfragen" />
      ) : (
        <ul className="space-y-4">
          {list.map((order) => (
            <OrderCard key={order.id} order={order} now={now} />
          ))}
        </ul>
      )}
    </div>
  )
}

function OrderCard({ order, now }: { order: AdminOrder; now: number }) {
  const queryClient = useQueryClient()
  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ['admin'] })
    queryClient.invalidateQueries({ queryKey: ['products'] })
    queryClient.invalidateQueries({ queryKey: ['product'] })
  }
  const status = useMutation({ mutationFn: (s: OrderStatus) => setOrderStatus(order.id, s), onSuccess: refresh })
  const extend = useMutation({ mutationFn: () => extendPickup(order.id, order.pickup_until, 7), onSuccess: refresh })

  const open = order.status === 'requested' || order.status === 'confirmed'
  const left = Date.parse(order.pickup_until) - now
  const urgent = open && left < 2 * DAY
  const saleTotal = order.items.filter((i) => i.offer_type === 'sale').reduce((s, i) => s + i.amount_cents, 0)
  const donationTotal = order.items.filter((i) => i.offer_type === 'donation').reduce((s, i) => s + i.amount_cents, 0)
  const busy = status.isPending || extend.isPending
  const name = order.customer?.display_name || order.email || 'Unbekannt'

  return (
    <li className={`rounded-xl border bg-card p-5 ${urgent ? 'border-amber-300' : 'border-line'}`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-medium">{name}</p>
          <p className="text-sm text-muted">
            {order.email && (
              <a href={`mailto:${order.email}`} className="underline">
                {order.email}
              </a>
            )}
            {order.contact_phone && (
              <>
                {' · '}
                <a href={`tel:${order.contact_phone}`} className="underline">
                  {order.contact_phone}
                </a>
              </>
            )}
          </p>
        </div>
        <div className="text-right text-sm">
          <p className="font-medium">
            {ORDER_STATUS_LABELS[order.status]}
            {order.cancel_reason === 'expired' && ' (Frist abgelaufen)'}
            {order.cancel_reason === 'customer' && ' (vom Kunden)'}
          </p>
          <p className="text-muted">angefragt am {formatDate(order.created_at)}</p>
        </div>
      </div>

      <ul className="mt-4 space-y-1.5">
        {order.items.map((item) => (
          <li key={item.id} className="flex flex-wrap items-center justify-between gap-2 text-sm">
            <span className="flex items-center gap-2">
              <OfferBadge offer={item.offer_type} />
              {item.product ? (
                <Link to={`/stuecke/${item.product.slug}`} className="hover:text-accent">
                  {item.product_title}
                </Link>
              ) : (
                item.product_title
              )}
            </span>
            <span className="text-muted">{item.offer_type === 'gift' ? 'geschenkt' : formatPrice(item.amount_cents)}</span>
          </li>
        ))}
      </ul>

      <div className="mt-4 space-y-1 border-t border-line pt-3 text-sm">
        {saleTotal > 0 && <p>Bei Übergabe zu bezahlen: {formatPrice(saleTotal)}</p>}
        {donationTotal > 0 && order.donation_recipient && (
          <p>
            Spende {formatPrice(donationTotal)} an <strong>{order.donation_recipient.name}</strong>
            {order.donation_recipient.is_direct ? ' (bei Übergabe)' : ' (spendet selbst über die Spendenseite)'}
          </p>
        )}
        {order.message && <p className="italic">„{order.message}“</p>}
        {open && (
          <p className={urgent ? 'font-medium text-amber-900' : ''}>
            Abholung bis {formatDate(order.pickup_until)}
            {left < 0 ? ' – abgelaufen, wird heute Nacht storniert' : urgent ? ' – läuft bald ab' : ''}
          </p>
        )}
      </div>

      {open && (
        <div className="mt-4 flex flex-wrap gap-2">
          {order.status === 'requested' && (
            <button disabled={busy} onClick={() => status.mutate('confirmed')} className={buttonClass()}>
              Bestätigen
            </button>
          )}
          {order.status === 'confirmed' && (
            <button disabled={busy} onClick={() => status.mutate('completed')} className={buttonClass()}>
              Abgeholt
            </button>
          )}
          <button disabled={busy} onClick={() => extend.mutate()} className={buttonClass('secondary')}>
            Frist +7 Tage
          </button>
          <ConfirmButton
            question="Stornieren? Die Stücke werden frei, die Person bekommt eine E-Mail."
            confirmLabel="Ja, stornieren"
            danger
            onConfirm={() => status.mutate('cancelled')}
            disabled={busy}
            className="rounded-full px-4 py-2 text-sm text-muted underline hover:text-red-700"
          >
            Stornieren
          </ConfirmButton>
        </div>
      )}
      <FormError>{status.isError || extend.isError ? errorMessage(status.error ?? extend.error) : null}</FormError>
    </li>
  )
}
