import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Link } from 'react-router'
import { buttonClass } from '../../components/classes'
import { ConfirmButton } from '../../components/ConfirmButton'
import { EmptyState, ErrorMessage, Spinner } from '../../components/ui'
import { deleteMessage, fetchMessages, setMessageStatus, type MessageStatus } from '../../features/admin/api'
import { formatDate } from '../../lib/format'

const FILTERS: Record<MessageStatus | 'alle', string> = {
  new: 'Neu',
  answered: 'Beantwortet',
  archived: 'Archiv',
  alle: 'Alle',
}

export function AdminMessagesPage() {
  const queryClient = useQueryClient()
  const messages = useQuery({ queryKey: ['admin', 'messages'], queryFn: fetchMessages })
  const [filter, setFilter] = useState<MessageStatus | 'alle'>('new')
  const refresh = () => queryClient.invalidateQueries({ queryKey: ['admin'] })
  const status = useMutation({
    mutationFn: ({ id, value }: { id: string; value: MessageStatus }) => setMessageStatus(id, value),
    onSuccess: refresh,
  })
  const del = useMutation({ mutationFn: deleteMessage, onSuccess: refresh })

  if (messages.isPending) return <Spinner />
  if (messages.isError) return <ErrorMessage error={messages.error} retry={() => messages.refetch()} />

  const list = messages.data.filter((m) => filter === 'alle' || m.status === filter)

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Nachrichten filtern">
        {Object.entries(FILTERS).map(([key, label]) => (
          <button
            key={key}
            role="tab"
            aria-selected={filter === key}
            onClick={() => setFilter(key as MessageStatus | 'alle')}
            className={`rounded-full px-3 py-1.5 text-sm font-medium ${filter === key ? 'bg-accent text-white' : 'bg-card text-ink hover:text-accent'}`}
          >
            {label} ({messages.data.filter((m) => key === 'alle' || m.status === key).length})
          </button>
        ))}
      </div>

      {list.length === 0 ? (
        <EmptyState title="Keine Nachrichten" />
      ) : (
        <ul className="space-y-4">
          {list.map((m) => (
            <li key={m.id} className="rounded-xl border border-line bg-card p-5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="font-medium">{m.subject}</p>
                <p className="text-sm text-muted">{formatDate(m.created_at)}</p>
              </div>
              <p className="text-sm text-muted">
                {m.name} ·{' '}
                <a href={`mailto:${m.email}`} className="underline">
                  {m.email}
                </a>
                {m.product && (
                  <>
                    {' · zu '}
                    <Link to={`/stuecke/${m.product.slug}`} className="underline">
                      {m.product.title}
                    </Link>
                  </>
                )}
              </p>
              <p className="mt-3 whitespace-pre-line">{m.message}</p>
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <a
                  href={`mailto:${m.email}?subject=${encodeURIComponent(`Re: ${m.subject}`)}`}
                  onClick={() => m.status === 'new' && status.mutate({ id: m.id, value: 'answered' })}
                  className={buttonClass()}
                >
                  Antworten
                </a>
                {m.status !== 'answered' && (
                  <button onClick={() => status.mutate({ id: m.id, value: 'answered' })} className={buttonClass('secondary')}>
                    Als beantwortet markieren
                  </button>
                )}
                {m.status !== 'archived' && (
                  <button onClick={() => status.mutate({ id: m.id, value: 'archived' })} className="px-3 text-sm text-muted underline hover:text-accent">
                    Archivieren
                  </button>
                )}
                <ConfirmButton
                  question="Nachricht endgültig löschen?"
                  confirmLabel="Ja, löschen"
                  danger
                  onConfirm={() => del.mutate(m.id)}
                  className="px-3 text-sm text-muted underline hover:text-red-700"
                >
                  Löschen
                </ConfirmButton>
              </div>
            </li>
          ))}
        </ul>
      )}
      <p className="text-xs text-muted">
        Datenschutz: Erledigte Nachrichten bitte nach etwa 6 Monaten löschen (docs/10-rechtliches.md).
      </p>
    </div>
  )
}
