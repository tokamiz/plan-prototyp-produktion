/** newsletter-confirm: Bestätigungslink aus der E-Mail (Seite /newsletter/bestaetigen ruft diese Funktion auf) */
import { UUID_PATTERN, admin, fail, handle, json, str } from '../_shared/http.ts'

handle(async (_req, body) => {
  const token = str(body.token, 64)
  if (!UUID_PATTERN.test(token)) return fail('invalid_token')

  const { data, error } = await admin
    .from('subscribers')
    .select('id, status')
    .eq('confirm_token', token)
    .maybeSingle()
  if (error) throw error
  if (!data) return fail('invalid_token', 404)

  if (data.status !== 'confirmed') {
    const { error: updateError } = await admin
      .from('subscribers')
      .update({ status: 'confirmed', confirmed_at: new Date().toISOString(), unsubscribed_at: null })
      .eq('id', data.id)
    if (updateError) throw updateError
  }
  return json({ ok: true })
})
