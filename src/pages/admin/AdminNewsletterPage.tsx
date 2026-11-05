import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router'
import { Notice } from '../../components/form'
import { ButtonLink, EmptyState, ErrorMessage, Spinner } from '../../components/ui'
import { fetchDashboard, fetchNewsletters } from '../../features/admin/api'
import { useCreated } from '../../features/admin/createdNotice'
import { formatDate } from '../../lib/format'

/** /admin/newsletter – Übersicht aller verschickten Newsletter */
export function AdminNewsletterPage() {
  const stats = useQuery({ queryKey: ['admin', 'dashboard'], queryFn: fetchDashboard })
  const history = useQuery({
    queryKey: ['admin', 'newsletters'],
    queryFn: fetchNewsletters,
    // Solange noch Mails rausgehen, den Versandstand alle 10 Sekunden aktualisieren
    refetchInterval: (query) =>
      query.state.data?.some((n) => n.delivered < n.recipient_count) ? 10_000 : false,
  })
  const created = useCreated()

  return (
    <div className="space-y-6">
      {created && (
        <Notice tone="success">
          „{created.title}“ wird verschickt. Die ersten Mails sind schon raus, der Rest folgt in den nächsten Minuten
          (höchstens 300 Mails pro Tag).
        </Notice>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted">
          {stats.data ? (
            <>
              <strong className="text-ink">{stats.data.subscribers.confirmed}</strong> bestätigte Abonnenten
              {stats.data.subscribers.pending > 0 &&
                ` · ${stats.data.subscribers.pending} ${stats.data.subscribers.pending === 1 ? 'hat' : 'haben'} noch nicht bestätigt`}
            </>
          ) : (
            '…'
          )}
        </p>
        <ButtonLink to="/admin/newsletter/neu">+ Neuer Newsletter</ButtonLink>
      </div>

      {history.isPending ? (
        <Spinner />
      ) : history.isError ? (
        <ErrorMessage error={history.error} retry={() => history.refetch()} />
      ) : history.data.length === 0 ? (
        <EmptyState title="Noch kein Newsletter verschickt" />
      ) : (
        <ul className="divide-y divide-line rounded-xl border border-line bg-card">
          {history.data.map((n) => {
            const done = n.delivered >= n.recipient_count
            return (
              <li key={n.id}>
                <Link
                  to={`/admin/newsletter/${n.id}`}
                  aria-current={n.id === created?.id ? 'true' : undefined}
                  className={`flex flex-wrap items-center justify-between gap-2 p-4 hover:bg-paper ${n.id === created?.id ? 'bg-gift-soft/60' : ''}`}
                >
                  <span className="font-medium">{n.subject}</span>
                  <span className="text-sm text-muted">
                    {formatDate(n.sent_at)} ·{' '}
                    <span className={done ? 'text-gift' : 'text-amber-900'}>
                      {n.delivered} von {n.recipient_count} zugestellt
                    </span>
                  </span>
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
