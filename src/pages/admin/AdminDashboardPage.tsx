import { useQuery } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { Notice } from '../../components/form'
import { ErrorMessage, Spinner } from '../../components/ui'
import { fetchDashboard } from '../../features/admin/api'
import { OFFER_LABELS, STATUS_LABELS } from '../../lib/format'
import type { OfferType, ProductStatus } from '../../lib/types'

export function AdminDashboardPage() {
  const stats = useQuery({ queryKey: ['admin', 'dashboard'], queryFn: fetchDashboard })
  if (stats.isPending) return <Spinner />
  if (stats.isError) return <ErrorMessage error={stats.error} retry={() => stats.refetch()} />
  const s = stats.data

  const offers: OfferType[] = ['sale', 'donation', 'gift']
  const statuses: ProductStatus[] = ['available', 'reserved', 'given']
  const countOf = (offer: OfferType, status: ProductStatus) =>
    s.products.filter((p) => p.offer_type === offer && p.status === status).length

  return (
    <div className="space-y-8">
      {s.mailErrors > 0 && (
        <Notice tone="warning">
          {s.mailErrors === 1 ? 'Eine E-Mail konnte' : `${s.mailErrors} E-Mails konnten`} nicht verschickt werden. Sie
          werden automatisch erneut versucht. Bleibt die Zahl, bitte die Einstellungen für Brevo prüfen
          (docs/09-entwicklung-und-deployment.md).
        </Notice>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat to="/admin/anfragen" label="Neue Anfragen" value={s.orders.requested} highlight={s.orders.requested > 0}>
          {s.orders.confirmed} bestätigt, warten auf Abholung
        </Stat>
        <Stat to="/admin/anfragen" label="Frist läuft bald ab" value={s.orders.expiring} highlight={s.orders.expiring > 0}>
          in den nächsten 2 Tagen oder schon abgelaufen
        </Stat>
        <Stat to="/admin/nachrichten" label="Neue Nachrichten" value={s.newMessages} highlight={s.newMessages > 0}>
          aus dem Kontaktformular
        </Stat>
        <Stat to="/admin/newsletter" label="Newsletter-Abonnenten" value={s.subscribers.confirmed}>
          {s.subscribers.pending} noch nicht bestätigt
        </Stat>
      </div>

      <section>
        <div className="flex items-baseline justify-between">
          <h2 className="text-xl font-semibold">Stücke</h2>
          <Link to="/admin/stuecke" className="text-sm text-accent hover:underline">
            Alle Stücke →
          </Link>
        </div>
        <div className="mt-3 overflow-x-auto rounded-xl border border-line bg-card">
          <table className="w-full text-sm">
            <thead className="text-left text-muted">
              <tr>
                <th className="p-3 font-medium">Angebotsart</th>
                {statuses.map((st) => (
                  <th key={st} className="p-3 text-right font-medium">
                    {STATUS_LABELS[st]}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {offers.map((offer) => (
                <tr key={offer}>
                  <td className="p-3">{OFFER_LABELS[offer]}</td>
                  {statuses.map((st) => (
                    <td key={st} className="p-3 text-right tabular-nums">
                      {countOf(offer, st)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-sm text-muted">Auf Wartelisten: {s.waiting} Einträge</p>
      </section>
    </div>
  )
}

function Stat({
  to,
  label,
  value,
  highlight = false,
  children,
}: {
  to: string
  label: string
  value: number
  highlight?: boolean
  children: ReactNode
}) {
  return (
    <Link
      to={to}
      className={`block rounded-xl border p-5 transition-shadow hover:shadow-md ${highlight ? 'border-accent/40 bg-sale-soft/40' : 'border-line bg-card'}`}
    >
      <p className="text-sm text-muted">{label}</p>
      <p className="mt-1 font-display text-4xl font-semibold tabular-nums">{value}</p>
      <p className="mt-1 text-xs text-muted">{children}</p>
    </Link>
  )
}
