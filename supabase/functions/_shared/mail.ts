import { env } from './env.ts'

export interface Mail {
  to: { email: string; name?: string }
  subject: string
  html: string
  text: string
  replyTo?: { email: string; name?: string }
  headers?: Record<string, string>
}

/**
 * Verschickt eine E-Mail.
 * - Mit BREVO_API_KEY: über die Brevo-API (online)
 * - Ohne: an das lokale Test-Postfach Mailpit (nichts wird echt verschickt)
 * Nur diese Funktion kennt den Mail-Dienst. Ein Wechsel des Anbieters betrifft nur diese Datei (E6).
 */
export async function sendMail(mail: Mail): Promise<void> {
  return env.brevoApiKey ? sendViaBrevo(mail, env.brevoApiKey) : sendViaMailpit(mail)
}

async function sendViaBrevo(mail: Mail, apiKey: string) {
  const response = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: { 'api-key': apiKey, 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({
      sender: { name: env.mailFromName, email: env.mailFromEmail },
      to: [mail.to],
      replyTo: mail.replyTo,
      subject: mail.subject,
      htmlContent: mail.html,
      textContent: mail.text,
      headers: mail.headers,
    }),
  })
  if (!response.ok) throw new Error(`Brevo ${response.status}: ${await response.text()}`)
}

async function sendViaMailpit(mail: Mail) {
  const response = await fetch(`${env.mailpitUrl}/api/v1/send`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      From: { Email: env.mailFromEmail, Name: env.mailFromName },
      To: [{ Email: mail.to.email, Name: mail.to.name ?? '' }],
      ReplyTo: mail.replyTo ? [{ Email: mail.replyTo.email, Name: mail.replyTo.name ?? '' }] : undefined,
      Subject: mail.subject,
      HTML: mail.html,
      Text: mail.text,
      Headers: mail.headers,
    }),
  })
  if (!response.ok) throw new Error(`Mailpit ${response.status}: ${await response.text()}`)
}
