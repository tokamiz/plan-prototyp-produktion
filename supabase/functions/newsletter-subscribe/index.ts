/**
 * newsletter-subscribe: Anmeldung mit Double-Opt-in.
 * Antwortet immer gleich („Bitte bestätige …“), damit niemand herausfinden kann,
 * welche Adressen schon angemeldet sind.
 */
import { EMAIL_PATTERN, admin, fail, handle, json, str } from '../_shared/http.ts'
import { deliverOutbox } from '../_shared/outbox.ts'

const RESEND_AFTER_MS = 2 * 60 * 1000

handle(async (_req, body) => {
  // Verstecktes Feld: Menschen sehen es nicht, Bots füllen es aus
  if (str(body.website, 200)) return json({ ok: true })

  const email = str(body.email, 254).toLowerCase()
  if (!EMAIL_PATTERN.test(email)) return fail('invalid_email')

  const { data: existing, error } = await admin
    .from('subscribers')
    .select('id, status, confirm_sent_at')
    .eq('email', email)
    .maybeSingle()
  if (error) throw error

  if (existing?.status === 'confirmed') return json({ ok: true })
  if (existing?.confirm_sent_at && Date.now() - Date.parse(existing.confirm_sent_at) < RESEND_AFTER_MS) {
    return json({ ok: true })
  }

  const confirmToken = crypto.randomUUID()
  const { error: upsertError } = await admin.from('subscribers').upsert(
    {
      email,
      status: 'pending',
      confirm_token: confirmToken,
      confirm_sent_at: new Date().toISOString(),
      unsubscribed_at: null,
    },
    { onConflict: 'email' },
  )
  if (upsertError) throw upsertError

  const { data: mail, error: outboxError } = await admin
    .from('email_outbox')
    .insert({ kind: 'newsletter_confirm', recipient: email, payload: { confirm_token: confirmToken } })
    .select('id')
    .single()
  if (outboxError) throw outboxError

  await deliverOutbox({ ids: [mail.id] })
  return json({ ok: true })
})
