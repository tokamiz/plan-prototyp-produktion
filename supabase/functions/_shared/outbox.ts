import { Marked } from 'npm:marked@15'
import { env } from './env.ts'
import { admin } from './http.ts'
import { sendMail, type Mail } from './mail.ts'
import * as t from './templates.ts'

/** Markdown → HTML; rohes HTML im Text wird als Text angezeigt, nicht ausgeführt (wie im Blog, E20) */
const markdown = new Marked({ renderer: { html: ({ text }) => t.escapeHtml(text) } })

interface OutboxRow {
  id: string
  kind: string
  recipient: string
  payload: Record<string, unknown>
}

/**
 * Verschickt Mails aus dem Postausgang.
 * - ids: nur diese Mails (Sofortversand direkt nach dem Anlegen)
 * - ohne ids: die nächsten offenen Mails (Aufruf durch pg_cron)
 * Fehler bei einer Mail halten die anderen nicht auf; sie wird später erneut versucht.
 */
export async function deliverOutbox(options: { ids?: string[]; limit?: number } = {}) {
  const { data: rows, error } = await admin.rpc('claim_outbox', {
    p_limit: options.limit ?? 50,
    p_daily_limit: env.dailyMailLimit,
    p_ids: options.ids ?? null,
  })
  if (error) throw error

  let sent = 0
  let failed = 0
  const newsletterCache = new Map<string, { subject: string; contentHtml: string; contentText: string }>()

  for (const row of (rows ?? []) as OutboxRow[]) {
    try {
      const rendered = await render(row, newsletterCache)
      const mail: Mail = { to: { email: row.recipient }, ...rendered }
      await sendMail(mail)
      await admin.from('email_outbox').update({ sent_at: new Date().toISOString(), last_error: null }).eq('id', row.id)
      sent++
    } catch (err) {
      failed++
      console.error(`Mail ${row.id} (${row.kind}) fehlgeschlagen:`, err)
      await admin.from('email_outbox').update({ last_error: String(err).slice(0, 1000) }).eq('id', row.id)
    }
  }
  return { sent, failed }
}

async function render(
  row: OutboxRow,
  newsletterCache: Map<string, { subject: string; contentHtml: string; contentText: string }>,
): Promise<Omit<Mail, 'to'>> {
  const site = env.siteUrl
  const payload = row.payload

  switch (row.kind) {
    case 'order_requested_owner': {
      const order = await loadOrder(payload.order_id)
      return { ...t.orderRequestedOwner(order, site), replyTo: { email: order.customer.email, name: order.customer.name } }
    }
    case 'order_received_customer':
      return t.orderReceivedCustomer(await loadOrder(payload.order_id), site)
    case 'order_confirmed_customer':
      return t.orderConfirmedCustomer(await loadOrder(payload.order_id), site)
    case 'order_cancelled_customer':
      return t.orderCancelledCustomer(await loadOrder(payload.order_id), site)
    case 'reservation_expired':
      return t.reservationExpired(await loadOrder(payload.order_id), site)
    case 'waitlist_available':
      return t.waitlistAvailable({ title: String(payload.product_title), slug: String(payload.product_slug) }, site)
    case 'waitlist_given':
      return t.waitlistGiven({ title: String(payload.product_title) }, site)
    case 'newsletter_confirm':
      return t.newsletterConfirm(String(payload.confirm_token), site)
    case 'newsletter': {
      const issue = await loadNewsletter(String(payload.newsletter_id), newsletterCache)
      const unsubscribeUrl = `${site}/newsletter/abmelden?token=${payload.unsubscribe_token}`
      return {
        ...t.newsletterIssue(issue, unsubscribeUrl),
        headers: { 'List-Unsubscribe': `<${unsubscribeUrl}>` },
      }
    }
    case 'contact_message': {
      const message = payload as Parameters<typeof t.contactMessage>[0]
      return { ...t.contactMessage(message, site), replyTo: { email: message.email, name: message.name } }
    }
    default:
      throw new Error(`Unbekannte Mail-Art: ${row.kind}`)
  }
}

async function loadOrder(orderId: unknown): Promise<t.OrderData> {
  const { data, error } = await admin.rpc('order_mail_data', { p_order_id: String(orderId) })
  if (error) throw error
  if (!data) throw new Error(`Anfrage ${orderId} nicht gefunden`)
  return data as t.OrderData
}

async function loadNewsletter(
  id: string,
  cache: Map<string, { subject: string; contentHtml: string; contentText: string }>,
) {
  const cached = cache.get(id)
  if (cached) return cached
  const { data, error } = await admin.from('newsletters').select('subject, content').eq('id', id).single()
  if (error) throw error
  const contentHtml = await markdown.parse(data.content)
  const issue = { subject: data.subject, contentHtml, contentText: data.content }
  cache.set(id, issue)
  return issue
}
