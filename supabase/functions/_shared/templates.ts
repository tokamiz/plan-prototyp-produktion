/**
 * Texte aller E-Mails. Reine Funktionen ohne Datenbank, daher mit Vitest testbar
 * (src/../supabase/functions/_shared/templates.test.ts).
 * Die Wortwahl wird zum Schluss gemeinsam mit den Website-Texten überarbeitet.
 */

export interface Rendered {
  subject: string
  html: string
  text: string
}

export interface OrderData {
  id: string
  pickup_until: string
  message: string | null
  contact_phone: string | null
  customer: { name: string; email: string }
  owner: { name: string; email: string }
  donation_recipient: { name: string; donation_url: string | null; is_direct: boolean } | null
  items: { title: string; offer_type: 'sale' | 'donation' | 'gift'; amount_cents: number; slug: string | null }[]
}

const SITE_NAME = 'Ein freundlicher Flohmarkt'
const euro = new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' })
const day = new Intl.DateTimeFormat('de-DE', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Berlin' })

export const formatEuro = (cents: number) => euro.format(cents / 100)
export const formatDay = (iso: string) => day.format(new Date(iso))

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

// ---------------------------------------------------------------- Bausteine

/** Absatz: als HTML (escaped) und als Text */
type Block = { html: string; text: string }

const p = (text: string): Block => ({ html: `<p>${escapeHtml(text)}</p>`, text })
const button = (label: string, url: string): Block => ({
  html: `<p><a href="${escapeHtml(url)}" style="display:inline-block;background:#a64b2a;color:#fff;padding:10px 18px;border-radius:999px;text-decoration:none">${escapeHtml(label)}</a></p>`,
  text: `${label}: ${url}`,
})
const list = (rows: string[]): Block => ({
  html: `<ul>${rows.map((r) => `<li>${escapeHtml(r)}</li>`).join('')}</ul>`,
  text: rows.map((r) => `- ${r}`).join('\n'),
})
const raw = (html: string, text: string): Block => ({ html, text })

function layout(subject: string, blocks: Block[], footer?: Block): Rendered {
  const html = `<!doctype html><html lang="de"><body style="margin:0;background:#fbf7f0;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:#2b2723;line-height:1.5">
<div style="max-width:560px;margin:0 auto;padding:24px">
<p style="font-family:Georgia,serif;font-size:20px;font-weight:600;margin:0 0 16px">${SITE_NAME}</p>
<div style="background:#fff;border:1px solid #e7ddd0;border-radius:12px;padding:20px">
${blocks.map((b) => b.html).join('\n')}
</div>
<div style="font-size:12px;color:#6b625a;margin-top:16px">${footer?.html ?? ''}</div>
</div></body></html>`
  const text = [...blocks.map((b) => b.text), footer ? `--\n${footer.text}` : ''].filter(Boolean).join('\n\n')
  return { subject, html, text }
}

function itemLine(item: OrderData['items'][number]): string {
  if (item.offer_type === 'gift') return `${item.title} (geschenkt)`
  if (item.offer_type === 'donation') return `${item.title} (Spende ${formatEuro(item.amount_cents)})`
  return `${item.title} (${formatEuro(item.amount_cents)})`
}

function paymentBlocks(order: OrderData): Block[] {
  const sale = order.items.filter((i) => i.offer_type === 'sale').reduce((s, i) => s + i.amount_cents, 0)
  const donation = order.items.filter((i) => i.offer_type === 'donation').reduce((s, i) => s + i.amount_cents, 0)
  const blocks: Block[] = []
  if (sale > 0) blocks.push(p(`Zu bezahlen bei der Übergabe: ${formatEuro(sale)}`))
  if (donation > 0 && order.donation_recipient) {
    blocks.push(
      p(
        order.donation_recipient.is_direct
          ? `Deine Spende von ${formatEuro(donation)} geht direkt an uns und wird bei der Übergabe bezahlt.`
          : `Deine Spende von ${formatEuro(donation)} geht an ${order.donation_recipient.name}.`,
      ),
    )
  }
  return blocks
}

// ---------------------------------------------------------------- Anfragen

export function orderRequestedOwner(order: OrderData, siteUrl: string): Rendered {
  return layout(`Neue Anfrage von ${order.customer.name || order.customer.email}`, [
    p(`${order.customer.name || 'Jemand'} hat folgende Stücke angefragt. Sie sind jetzt reserviert.`),
    list(order.items.map(itemLine)),
    ...(order.donation_recipient ? [p(`Spende an: ${order.donation_recipient.name}`)] : []),
    ...(order.message ? [p(`Nachricht: „${order.message}“`)] : []),
    list([
      `E-Mail: ${order.customer.email}`,
      ...(order.contact_phone ? [`Telefon: ${order.contact_phone}`] : []),
      `Abholung bis: ${formatDay(order.pickup_until)}`,
    ]),
    button('Anfrage im Admin-Bereich ansehen', `${siteUrl}/admin/anfragen`),
  ])
}

export function orderReceivedCustomer(order: OrderData, siteUrl: string): Rendered {
  return layout('Deine Anfrage ist angekommen', [
    p(`Hallo ${order.customer.name || ''},`.replace(' ,', ',')),
    p('danke für deine Anfrage! Diese Stücke sind jetzt für dich reserviert:'),
    list(order.items.map(itemLine)),
    ...paymentBlocks(order),
    p(
      `Bitte hole die Stücke bis zum ${formatDay(order.pickup_until)} ab. Wir melden uns bei dir, um die Übergabe zu vereinbaren. Wenn es bis dahin nicht klappt, gib uns bitte Bescheid – sonst wird die Reservierung automatisch storniert.`,
    ),
    button('Meine Anfragen ansehen', `${siteUrl}/konto`),
  ])
}

export function orderConfirmedCustomer(order: OrderData, siteUrl: string): Rendered {
  const recipient = order.donation_recipient
  const donationLink = recipient && !recipient.is_direct && recipient.donation_url
  return layout('Deine Anfrage ist bestätigt', [
    p(`Hallo ${order.customer.name || ''},`.replace(' ,', ',')),
    p('wir haben deine Anfrage bestätigt:'),
    list(order.items.map(itemLine)),
    ...paymentBlocks(order),
    ...(donationLink
      ? [p(`Deine Spende überweist du bitte selbst an ${recipient.name}:`), button('Zur Spendenseite', donationLink)]
      : []),
    p(`Abholung bis: ${formatDay(order.pickup_until)}`),
    button('Meine Anfragen ansehen', `${siteUrl}/konto`),
  ])
}

export function orderCancelledCustomer(order: OrderData, siteUrl: string): Rendered {
  return layout('Deine Anfrage wurde storniert', [
    p(`Hallo ${order.customer.name || ''},`.replace(' ,', ',')),
    p('leider mussten wir deine Anfrage stornieren:'),
    list(order.items.map((i) => i.title)),
    p('Bei Fragen melde dich gern bei uns.'),
    button('Weiter stöbern', `${siteUrl}/stuecke`),
  ])
}

export function reservationExpired(order: OrderData, siteUrl: string): Rendered {
  return layout('Deine Reservierung ist abgelaufen', [
    p(`Hallo ${order.customer.name || ''},`.replace(' ,', ',')),
    p('die Abholfrist für diese Stücke ist abgelaufen, deshalb wurde die Reservierung storniert:'),
    list(order.items.map((i) => i.title)),
    p('Wenn du die Stücke noch möchtest und sie noch frei sind, kannst du sie gern erneut anfragen.'),
    button('Zu den Stücken', `${siteUrl}/stuecke`),
  ])
}

// ---------------------------------------------------------------- Warteliste

export function waitlistAvailable(product: { title: string; slug: string }, siteUrl: string): Rendered {
  return layout(`Wieder frei: ${product.title}`, [
    p(`Gute Nachricht: „${product.title}“ ist wieder verfügbar.`),
    p('Alle auf der Warteliste bekommen diese Nachricht gleichzeitig. Wer zuerst anfragt, bekommt das Stück.'),
    button('Jetzt ansehen', `${siteUrl}/stuecke/${product.slug}`),
  ])
}

export function waitlistGiven(product: { title: string }, siteUrl: string): Rendered {
  return layout(`Leider vergeben: ${product.title}`, [
    p(`„${product.title}“ hat ein neues Zuhause gefunden. Deshalb haben wir dich von der Warteliste genommen.`),
    p('Schau dich gern weiter um – vielleicht ist etwas anderes für dich dabei.'),
    button('Weiter stöbern', `${siteUrl}/stuecke`),
  ])
}

// ---------------------------------------------------------------- Newsletter

export function newsletterConfirm(token: string, siteUrl: string): Rendered {
  return layout('Bitte bestätige deine Newsletter-Anmeldung', [
    p('Du möchtest über neue Stücke informiert werden? Dann bestätige bitte kurz deine E-Mail-Adresse:'),
    button('Anmeldung bestätigen', `${siteUrl}/newsletter/bestaetigen?token=${token}`),
    p('Wenn du dich nicht angemeldet hast, kannst du diese E-Mail einfach ignorieren.'),
  ])
}

export function newsletterIssue(
  issue: { subject: string; contentHtml: string; contentText: string },
  unsubscribeUrl: string,
): Rendered {
  return layout(issue.subject, [raw(issue.contentHtml, issue.contentText)], {
    html: `Du bekommst diese E-Mail, weil du den Newsletter abonniert hast. <a href="${escapeHtml(unsubscribeUrl)}" style="color:#6b625a">Abmelden</a>`,
    text: `Abmelden: ${unsubscribeUrl}`,
  })
}

// ---------------------------------------------------------------- Kontaktformular

export function contactMessage(
  message: { name: string; email: string; subject: string; message: string; product_title?: string | null; product_slug?: string | null },
  siteUrl: string,
): Rendered {
  return layout(`Kontakt: ${message.subject}`, [
    p(`${message.name} (${message.email}) hat geschrieben:`),
    ...(message.product_title ? [p(`Zum Stück: ${message.product_title} – ${siteUrl}/stuecke/${message.product_slug}`)] : []),
    raw(
      `<blockquote style="border-left:3px solid #e7ddd0;margin:0;padding-left:12px;white-space:pre-line">${escapeHtml(message.message)}</blockquote>`,
      message.message,
    ),
    p('Mit „Antworten“ in deinem E-Mail-Programm antwortest du direkt an diese Person.'),
    button('Alle Nachrichten im Admin-Bereich', `${siteUrl}/admin/nachrichten`),
  ])
}
