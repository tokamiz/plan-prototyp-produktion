/**
 * contact-submit: Kontaktformular (auch ohne Login).
 * Spam-Schutz ohne Captcha (E24): verstecktes Feld, Mindest-Ausfüllzeit,
 * höchstens 5 Nachrichten pro E-Mail-Adresse und Stunde.
 * Empfänger: Besitzer des Stücks (bei „Frage zu diesem Stück“), sonst die Admin.
 */
import { EMAIL_PATTERN, UUID_PATTERN, admin, currentUser, fail, handle, json, str } from '../_shared/http.ts'
import { deliverOutbox } from '../_shared/outbox.ts'

const MIN_FILL_MS = 3000
const MAX_PER_HOUR = 5

handle(async (req, body) => {
  // Bots: verstecktes Feld ausgefüllt oder Formular in unter 3 Sekunden abgeschickt.
  // Wir antworten „ok“, damit Bots nichts lernen, speichern aber nichts.
  if (str(body.website, 200)) return json({ ok: true })
  if (typeof body.elapsedMs !== 'number' || body.elapsedMs < MIN_FILL_MS) return json({ ok: true })

  const name = str(body.name, 100)
  const email = str(body.email, 254)
  const subject = str(body.subject, 200)
  const message = str(body.message, 5000)
  const productId = str(body.productId, 64) || null
  if (!name || !subject || !message || !EMAIL_PATTERN.test(email)) return fail('invalid_input')
  if (productId && !UUID_PATTERN.test(productId)) return fail('invalid_input')

  const since = new Date(Date.now() - 60 * 60 * 1000).toISOString()
  const { count, error: countError } = await admin
    .from('contact_messages')
    .select('id', { count: 'exact', head: true })
    .ilike('email', email)
    .gte('created_at', since)
  if (countError) throw countError
  if ((count ?? 0) >= MAX_PER_HOUR) return fail('rate_limited', 429)

  const user = await currentUser(req)
  const { data: product } = productId
    ? await admin.from('products').select('id, title, slug').eq('id', productId).maybeSingle()
    : { data: null }

  const { error: insertError } = await admin.from('contact_messages').insert({
    name,
    email,
    subject,
    message,
    product_id: product?.id ?? null,
    user_id: user?.id ?? null,
  })
  if (insertError) throw insertError

  const { data: recipient, error: recipientError } = await admin.rpc('contact_recipient', {
    p_product_id: product?.id ?? null,
  })
  if (recipientError) throw recipientError

  if (recipient) {
    const { data: mail, error: outboxError } = await admin
      .from('email_outbox')
      .insert({
        kind: 'contact_message',
        recipient,
        payload: { name, email, subject, message, product_title: product?.title ?? null, product_slug: product?.slug ?? null },
      })
      .select('id')
      .single()
    if (outboxError) throw outboxError
    await deliverOutbox({ ids: [mail.id] })
  }
  return json({ ok: true })
})
