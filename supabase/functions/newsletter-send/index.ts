/**
 * newsletter-send: Newsletter an alle bestätigten Abonnenten (nur Admin).
 * Jede Mail kommt einzeln in den Postausgang (persönlicher Abmeldelink).
 * Die ersten werden sofort verschickt, der Rest alle 5 Minuten – unter Beachtung
 * des Tageslimits von Brevo (E47).
 */
import { admin, currentUser, fail, handle, json, str } from '../_shared/http.ts'
import { deliverOutbox } from '../_shared/outbox.ts'

handle(async (req, body) => {
  const user = await currentUser(req)
  if (!user) return fail('not_authenticated', 401)
  const { data: profile } = await admin.from('profiles').select('role').eq('id', user.id).single()
  if (profile?.role !== 'admin') return fail('forbidden', 403)

  const subject = str(body.subject, 200)
  const content = str(body.content, 50_000)
  if (!subject || !content) return fail('invalid_input')

  const { data: subscribers, error: subError } = await admin
    .from('subscribers')
    .select('email, unsubscribe_token')
    .eq('status', 'confirmed')
  if (subError) throw subError
  if (!subscribers.length) return fail('no_subscribers')

  const { data: newsletter, error: nlError } = await admin
    .from('newsletters')
    .insert({ subject, content, created_by: user.id, recipient_count: subscribers.length })
    .select('id')
    .single()
  if (nlError) throw nlError

  const { data: mails, error: outboxError } = await admin
    .from('email_outbox')
    .insert(
      subscribers.map((s) => ({
        kind: 'newsletter',
        recipient: s.email,
        payload: { newsletter_id: newsletter.id, unsubscribe_token: s.unsubscribe_token },
      })),
    )
    .select('id')
  if (outboxError) throw outboxError

  const firstBatch = await deliverOutbox({ ids: mails.map((m) => m.id), limit: 50 })
  return json({ ok: true, newsletterId: newsletter.id, recipients: subscribers.length, sentNow: firstBatch.sent })
})
