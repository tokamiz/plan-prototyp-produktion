/** newsletter-unsubscribe: Abmeldelink aus jedem Newsletter (Seite /newsletter/abmelden ruft diese Funktion auf) */
import { UUID_PATTERN, admin, fail, handle, json, str } from '../_shared/http.ts'

handle(async (_req, body) => {
  const token = str(body.token, 64)
  if (!UUID_PATTERN.test(token)) return fail('invalid_token')

  const { data, error } = await admin
    .from('subscribers')
    .update({ status: 'unsubscribed', unsubscribed_at: new Date().toISOString() })
    .eq('unsubscribe_token', token)
    .select('id')
  if (error) throw error
  if (!data?.length) return fail('invalid_token', 404)
  return json({ ok: true })
})
