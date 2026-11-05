/**
 * Übersetzt Fehler von Supabase (Login) und unserer Datenbank (request_order,
 * join_waitlist) in verständliche deutsche Sätze.
 */

const AUTH_MESSAGES: Record<string, string> = {
  invalid_credentials: 'E-Mail-Adresse oder Passwort ist falsch.',
  email_not_confirmed: 'Bitte bestätige zuerst deine E-Mail-Adresse. Den Link findest du in deinem Postfach.',
  user_already_exists: 'Mit dieser E-Mail-Adresse gibt es schon ein Konto.',
  weak_password: 'Dieses Passwort ist zu schwach. Bitte wähle ein längeres.',
  same_password: 'Das neue Passwort muss sich vom alten unterscheiden.',
  over_email_send_rate_limit: 'Aus Sicherheitsgründen geht das nur einmal pro Minute. Bitte warte kurz und versuche es dann noch einmal.',
  over_request_rate_limit: 'Zu viele Versuche. Bitte warte einen Moment.',
  signup_disabled: 'Neue Registrierungen sind gerade nicht möglich.',
}

const DB_MESSAGES: Record<string, string> = {
  not_authenticated: 'Bitte melde dich an.',
  empty_cart: 'Dein Korb ist leer.',
  product_not_found: 'Ein Stück aus deinem Korb gibt es nicht mehr.',
  product_unavailable: 'Ein Stück aus deinem Korb wurde gerade von jemand anderem angefragt.',
  gift_limit_exceeded: 'Du kannst höchstens 3 Geschenke gleichzeitig anfragen.',
  donation_recipient_required: 'Bitte wähle aus, wem deine Spende zugutekommen soll.',
  invalid_donation_amount: 'Bitte gib für jedes Spenden-Stück einen Betrag über 0 € ein.',
  product_not_reserved: 'Dieses Stück ist nicht mehr reserviert – du kannst es direkt anfragen.',
  own_reservation: 'Du hast dieses Stück selbst reserviert.',
  already_on_waitlist: 'Du stehst bereits auf der Warteliste.',
  invalid_status_transition: 'Dieser Statuswechsel ist nicht möglich.',
  // Edge Functions (supabase/functions)
  invalid_email: 'Bitte gib eine gültige E-Mail-Adresse ein.',
  invalid_input: 'Bitte fülle alle Pflichtfelder aus.',
  invalid_token: 'Dieser Link ist ungültig oder wurde schon verwendet.',
  rate_limited: 'Du hast gerade schon mehrere Nachrichten geschickt. Bitte versuche es in einer Stunde noch einmal.',
  forbidden: 'Dafür fehlen dir die Rechte.',
  no_subscribers: 'Es gibt noch keine bestätigten Abonnenten.',
  // Admin-Bereich
  invalid_image: 'Bitte wähle eine Bilddatei aus (JPG, PNG, WebP, HEIC).',
  image_convert_failed: 'Das Bild konnte nicht verarbeitet werden. Versuche es bitte mit einem anderen Foto.',
}

const FALLBACK = 'Da ist etwas schiefgelaufen. Bitte versuche es noch einmal.'

export function errorMessage(error: unknown): string {
  if (error && typeof error === 'object') {
    const { code, message } = error as { code?: unknown; message?: unknown }
    if (typeof code === 'string' && AUTH_MESSAGES[code]) return AUTH_MESSAGES[code]
    if (typeof message === 'string' && DB_MESSAGES[message]) return DB_MESSAGES[message]
  }
  return FALLBACK
}

/** Kennung eines Datenbank-Fehlers aus unseren Funktionen, z. B. „product_unavailable“ */
export function errorKey(error: unknown): string | null {
  const message = (error as { message?: unknown } | null)?.message
  return typeof message === 'string' && message in DB_MESSAGES ? message : null
}

/** Zusatzangaben eines Datenbank-Fehlers, z. B. die IDs nicht mehr verfügbarer Stücke */
export function errorDetails(error: unknown): string[] {
  const details = (error as { details?: unknown } | null)?.details
  return typeof details === 'string' && details ? details.split(',') : []
}
