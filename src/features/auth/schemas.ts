import { z } from 'zod'

/** Gleiche Regeln wie in Supabase (supabase/config.toml: minimum_password_length = 8) */
export const MIN_PASSWORD_LENGTH = 8

const email = z.string().trim().min(1, 'Bitte gib deine E-Mail-Adresse ein.').email('Bitte gib eine gültige E-Mail-Adresse ein.')
const password = z.string().min(MIN_PASSWORD_LENGTH, `Das Passwort braucht mindestens ${MIN_PASSWORD_LENGTH} Zeichen.`)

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
