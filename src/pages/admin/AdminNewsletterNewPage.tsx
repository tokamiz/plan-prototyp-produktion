import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import Markdown from 'react-markdown'
import { Link, useNavigate } from 'react-router'
import { buttonClass } from '../../components/classes'
import { ConfirmBox } from '../../components/ConfirmButton'
import { FormError, TextAreaField, TextField } from '../../components/form'
import { fetchDashboard } from '../../features/admin/api'
import { createdState } from '../../features/admin/createdNotice'
import { newsletterSchema, type NewsletterFormValues } from '../../features/admin/schemas'
import { errorMessage } from '../../lib/errors'
import { callFunction } from '../../lib/functions'

/** /admin/newsletter/neu – schreiben und senden, danach zurück zur Übersicht (E72) */
export function AdminNewsletterNewPage() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const stats = useQuery({ queryKey: ['admin', 'dashboard'], queryFn: fetchDashboard })
  const [preview, setPreview] = useState(false)
  // Werte, die nach der Rückfrage verschickt werden (null = keine Rückfrage offen)
  const [pending, setPending] = useState<NewsletterFormValues | null>(null)
  const form = useForm<NewsletterFormValues>({ resolver: zodResolver(newsletterSchema), defaultValues: { subject: '', content: '' } })
  const errors = form.formState.errors
  const content = useWatch({ control: form.control, name: 'content' })
  const recipients = stats.data?.subscribers.confirmed ?? 0

  const send = useMutation({
    mutationFn: (values: NewsletterFormValues) =>
      callFunction<{ newsletterId: string; recipients: number; sentNow: number }>('newsletter-send', values),
    onSuccess: (result, values) => {
      queryClient.invalidateQueries({ queryKey: ['admin'] })
      navigate('/admin/newsletter', createdState(result.newsletterId, values.subject))
    },
  })

  return (
    <form
      onSubmit={form.handleSubmit((values) => setPending(values))}
      noValidate
      className="max-w-3xl space-y-4"
    >
      <Link to="/admin/newsletter" className="text-sm text-muted hover:text-accent">
        ← Alle Newsletter
      </Link>
      <h2 className="text-2xl font-semibold">Neuer Newsletter</h2>
      <p className="text-sm text-muted">
        Geht an <strong>{stats.isPending ? '…' : recipients}</strong> bestätigte Abonnenten. Jede Mail enthält
        automatisch einen Abmeldelink.
      </p>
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
      {pending ? (
        <ConfirmBox
          question={`Newsletter jetzt an ${recipients} Abonnenten senden?`}
          confirmLabel={send.isPending ? 'Wird gesendet …' : 'Ja, senden'}
          busy={send.isPending}
          onConfirm={() => send.mutate(pending)}
          onCancel={() => setPending(null)}
        />
      ) : (
        <button type="submit" disabled={stats.isPending || recipients === 0} className={buttonClass()}>
          Newsletter senden
        </button>
      )}
      {recipients === 0 && stats.isSuccess && (
        <p className="text-sm text-muted">Es gibt noch keine bestätigten Abonnenten.</p>
      )}
    </form>
  )
}
