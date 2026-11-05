import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import Markdown from 'react-markdown'
import { buttonClass } from '../../components/classes'
import { FormError, Notice, TextAreaField, TextField } from '../../components/form'
import { ErrorMessage, Spinner } from '../../components/ui'
import { fetchDashboard, fetchNewsletters } from '../../features/admin/api'
import { newsletterSchema, type NewsletterFormValues } from '../../features/admin/schemas'
import { errorMessage } from '../../lib/errors'
import { formatDate } from '../../lib/format'
import { callFunction } from '../../lib/functions'

export function AdminNewsletterPage() {
  const queryClient = useQueryClient()
  const stats = useQuery({ queryKey: ['admin', 'dashboard'], queryFn: fetchDashboard })
  const history = useQuery({ queryKey: ['admin', 'newsletters'], queryFn: fetchNewsletters })
  const [preview, setPreview] = useState(false)
  const form = useForm<NewsletterFormValues>({ resolver: zodResolver(newsletterSchema), defaultValues: { subject: '', content: '' } })
  const errors = form.formState.errors
  const content = useWatch({ control: form.control, name: 'content' })
  const recipients = stats.data?.subscribers.confirmed ?? 0

  const send = useMutation({
    mutationFn: (values: NewsletterFormValues) =>
      callFunction<{ recipients: number; sentNow: number }>('newsletter-send', values),
    onSuccess: () => {
      form.reset()
      setPreview(false)
      queryClient.invalidateQueries({ queryKey: ['admin'] })
    },
  })

  return (
    <div className="grid gap-10 lg:grid-cols-[3fr_2fr]">
      <form
        onSubmit={form.handleSubmit((values) => {
          if (window.confirm(`Newsletter jetzt an ${recipients} Abonnenten senden?`)) send.mutate(values)
        })}
        noValidate
        className="space-y-4"
      >
        <h2 className="text-2xl font-semibold">Newsletter schreiben</h2>
        <p className="text-sm text-muted">
          Geht an <strong>{stats.isPending ? '…' : recipients}</strong> bestätigte Abonnenten
          {stats.data && stats.data.subscribers.pending > 0 &&
            ` (${stats.data.subscribers.pending} ${stats.data.subscribers.pending === 1 ? 'hat' : 'haben'} noch nicht bestätigt)`}.
          Jede Mail enthält automatisch einen Abmeldelink.
        </p>
        {send.isSuccess && (
          <Notice tone="success">
            Wird an {send.data.recipients} Abonnenten verschickt. {send.data.sentNow} sind schon raus, der Rest folgt in
            den nächsten Minuten (höchstens 300 Mails pro Tag).
          </Notice>
        )}
        <TextField label="Betreff" {...form.register('subject')} error={errors.subject} />
        <div>
          <div className="mb-1 flex justify-end">
            <button type="button" onClick={() => setPreview((v) => !v)} className="text-sm text-accent hover:underline">
              {preview ? 'Bearbeiten' : 'Vorschau'}
            </button>
          </div>
          {preview ? (
            <div className="prose-flohmarkt min-h-48 rounded-lg border border-line bg-card p-4">
              <Markdown>{content}</Markdown>
            </div>
          ) : (
            <TextAreaField
              label="Text"
              rows={12}
              hint="Formatierung wie im Blog: **fett**, ## Überschrift, - Aufzählung, [Link](https://…)"
              {...form.register('content')}
              error={errors.content}
            />
          )}
        </div>
        <FormError>{send.isError ? errorMessage(send.error) : null}</FormError>
        <button type="submit" disabled={send.isPending || stats.isPending || recipients === 0} className={buttonClass()}>
          {send.isPending ? 'Wird gesendet …' : 'Newsletter senden'}
        </button>
      </form>

      <section className="space-y-3">
        <h2 className="text-2xl font-semibold">Verschickt</h2>
        {history.isPending ? (
          <Spinner />
        ) : history.isError ? (
          <ErrorMessage error={history.error} retry={() => history.refetch()} />
        ) : history.data.length === 0 ? (
          <p className="text-muted">Noch kein Newsletter verschickt.</p>
        ) : (
          <ul className="divide-y divide-line rounded-xl border border-line bg-card">
            {history.data.map((n) => (
              <li key={n.id} className="p-4">
                <p className="font-medium">{n.subject}</p>
                <p className="text-sm text-muted">
                  {formatDate(n.sent_at)} · {n.delivered} von {n.recipient_count} zugestellt
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
