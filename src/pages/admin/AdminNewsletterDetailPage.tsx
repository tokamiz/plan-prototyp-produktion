import { useQuery } from '@tanstack/react-query'
import Markdown from 'react-markdown'
import { Link, useParams } from 'react-router'
import { ErrorMessage, Spinner } from '../../components/ui'
import { fetchNewsletter } from '../../features/admin/api'
import { formatDate } from '../../lib/format'

/** /admin/newsletter/:id – verschickten Newsletter ansehen */
export function AdminNewsletterDetailPage() {
  const { id = '' } = useParams()
  const issue = useQuery({ queryKey: ['admin', 'newsletter', id], queryFn: () => fetchNewsletter(id) })

  if (issue.isPending) return <Spinner />
  if (issue.isError) return <ErrorMessage error={issue.error} retry={() => issue.refetch()} />
  const n = issue.data

  return (
    <div className="max-w-3xl space-y-4">
      <Link to="/admin/newsletter" className="text-sm text-muted hover:text-accent">
        ← Alle Newsletter
      </Link>
      <h2 className="text-2xl font-semibold">{n.subject}</h2>
      <p className="text-sm text-muted">
        Verschickt am {formatDate(n.sent_at)} an {n.recipient_count} Abonnenten
      </p>
      <div className="prose-flohmarkt rounded-xl border border-line bg-card p-5">
        <Markdown>{n.content}</Markdown>
      </div>
    </div>
  )
}
