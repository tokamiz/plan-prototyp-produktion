/**
 * Einstellungen der Edge Functions.
 * Lokal: supabase/functions/.env (Vorlage: .env.example)
 * Online: `npx supabase secrets set NAME=wert` (siehe docs/09-entwicklung-und-deployment.md)
 * SUPABASE_URL und SUPABASE_SERVICE_ROLE_KEY stellt Supabase automatisch bereit.
 */
function required(name: string): string {
  const value = Deno.env.get(name)
  if (!value) throw new Error(`Umgebungsvariable ${name} fehlt`)
  return value
}

export const env = {
  supabaseUrl: required('SUPABASE_URL'),
  serviceRoleKey: required('SUPABASE_SERVICE_ROLE_KEY'),
  /** Adresse der Website, für Links in E-Mails */
  siteUrl: (Deno.env.get('SITE_URL') ?? 'http://localhost:5173').replace(/\/$/, ''),
  /** Absender, z. B. „Ein freundlicher Flohmarkt <post@freundlicher-flohmarkt.de>“ */
  mailFromName: Deno.env.get('MAIL_FROM_NAME') ?? 'Ein freundlicher Flohmarkt',
  mailFromEmail: Deno.env.get('MAIL_FROM_EMAIL') ?? 'post@flohmarkt.local',
  /** Gesetzt = Versand über Brevo. Nicht gesetzt = lokales Test-Postfach Mailpit */
  brevoApiKey: Deno.env.get('BREVO_API_KEY') ?? null,
  mailpitUrl: Deno.env.get('MAILPIT_URL') ?? 'http://supabase_inbucket_freundlicher-flohmarkt:8025',
  /** Brevo Free: 300 Mails pro Tag */
  dailyMailLimit: Number(Deno.env.get('DAILY_MAIL_LIMIT') ?? '300'),
  /** Gemeinsames Geheimnis mit pg_cron (Vault: outbox_secret) */
  outboxSecret: Deno.env.get('OUTBOX_SECRET') ?? null,
}
