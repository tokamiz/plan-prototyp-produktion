import { z } from 'zod'

/** Gleiche Regeln wie in Supabase (supabase/config.toml: minimum_password_length = 8) */
export const MIN_PASSWORD_LENGTH = 8

const email = z.string().trim().min(1, 'Bitte gib deine E-Mail-Adresse ein.').email('Bitte gib eine gültige E-Mail-Adresse ein.')
/**
 * Passwort-Regeln. Dieselben Regeln prüft Supabase auf dem Server
 * (supabase/config.toml: password_requirements = "lower_upper_letters_digits_symbols").
 * Supabase zählt nur A–Z/a–z als Buchstaben und nur diese Zeichen als Sonderzeichen:
 */
export const PASSWORD_SYMBOLS = `!@#$%^&*()_+-=[]{};':"|<>?,./\`~\\`

export const PASSWORD_RULES = [
  { label: `Mindestens ${MIN_PASSWORD_LENGTH} Zeichen`, test: (v: string) => v.length >= MIN_PASSWORD_LENGTH },
  { label: 'Ein Großbuchstabe (A–Z)', test: (v: string) => /[A-Z]/.test(v) },
  { label: 'Ein Kleinbuchstabe (a–z)', test: (v: string) => /[a-z]/.test(v) },
  { label: 'Eine Zahl', test: (v: string) => /[0-9]/.test(v) },
  { label: 'Ein Sonderzeichen, z. B. ! ? # % & *', test: (v: string) => [...v].some((c) => PASSWORD_SYMBOLS.includes(c)) },
] as const

const password = z.string().superRefine((value, ctx) => {
  const missing = PASSWORD_RULES.filter((rule) => !rule.test(value)).map((rule) => rule.label)
  if (missing.length) {
    ctx.addIssue({ code: 'custom', message: `Es fehlt noch: ${missing.join(', ')}.` })
  }
})

export const loginSchema = z.object({
  email,
  password: z.string().min(1, 'Bitte gib dein Passwort ein.'),
})

export const registerSchema = z
  .object({
    displayName: z.string().trim().min(1, 'Bitte gib deinen Namen ein.').max(80, 'Höchstens 80 Zeichen.'),
    email,
    password,
    passwordRepeat: z.string(),
    newsletter: z.boolean(),
  })
  .refine((data) => data.password === data.passwordRepeat, {
    message: 'Die Passwörter stimmen nicht überein.',
    path: ['passwordRepeat'],
  })

export const forgotPasswordSchema = z.object({ email })

export const newPasswordSchema = z
  .object({ password, passwordRepeat: z.string() })
  .refine((data) => data.password === data.passwordRepeat, {
    message: 'Die Passwörter stimmen nicht überein.',
    path: ['passwordRepeat'],
  })

export type LoginValues = z.infer<typeof loginSchema>
export type RegisterValues = z.infer<typeof registerSchema>
export type ForgotPasswordValues = z.infer<typeof forgotPasswordSchema>
export type NewPasswordValues = z.infer<typeof newPasswordSchema>
