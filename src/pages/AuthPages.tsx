import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router'
import { buttonClass } from '../components/classes'
import { FormError, Notice, TextField } from '../components/form'
import { Container, PageTitle, Spinner } from '../components/ui'
import { site } from '../content/site'
import {
  MIN_PASSWORD_LENGTH,
  forgotPasswordSchema,
  loginSchema,
  newPasswordSchema,
  registerSchema,
  type ForgotPasswordValues,
  type LoginValues,
  type NewPasswordValues,
  type RegisterValues,
} from '../features/auth/schemas'
import { safeRedirect, useAuth } from '../features/auth/useAuth'
import { errorMessage } from '../lib/errors'
import { supabase } from '../lib/supabase'

function AuthCard({ title, lead, children }: { title: string; lead?: string; children: React.ReactNode }) {
  return (
    <Container className="max-w-md">
      <title>{`${title} · ${site.name}`}</title>
      <PageTitle lead={lead}>{title}</PageTitle>
      <div className="rounded-xl border border-line bg-card p-6">{children}</div>
    </Container>
  )
}

// ---------------------------------------------------------------- Anmelden

export function LoginPage() {
  const { user, loading } = useAuth()
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const target = safeRedirect(params.get('weiter'))
  const [serverError, setServerError] = useState<string | null>(null)
  const form = useForm<LoginValues>({ resolver: zodResolver(loginSchema) })

  if (loading) return <Container><Spinner /></Container>
  if (user) return <Navigate to={target} replace />

  const onSubmit = form.handleSubmit(async (values) => {
    setServerError(null)
    const { error } = await supabase.auth.signInWithPassword(values)
    if (error) return setServerError(errorMessage(error))
    navigate(target, { replace: true })
  })

  return (
    <AuthCard title="Anmelden" lead="Mit einem Konto kannst du Stücke anfragen und dich auf Wartelisten setzen.">
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        <TextField label="E-Mail-Adresse" type="email" autoComplete="email" {...form.register('email')} error={form.formState.errors.email} />
        <TextField label="Passwort" type="password" autoComplete="current-password" {...form.register('password')} error={form.formState.errors.password} />
        <FormError>{serverError}</FormError>
        <button type="submit" disabled={form.formState.isSubmitting} className={`${buttonClass()} w-full`}>
          {form.formState.isSubmitting ? 'Wird angemeldet …' : 'Anmelden'}
        </button>
      </form>
      <div className="mt-6 space-y-2 text-sm">
        <p>
          <Link to="/passwort-vergessen" className="text-accent hover:underline">
            Passwort vergessen?
          </Link>
        </p>
        <p>
          Noch kein Konto?{' '}
          <Link to={`/registrieren?weiter=${encodeURIComponent(target)}`} className="font-medium text-accent hover:underline">
            Jetzt registrieren
          </Link>
        </p>
      </div>
    </AuthCard>
  )
}

// ---------------------------------------------------------------- Registrieren

export function RegisterPage() {
  const { user, loading } = useAuth()
  const [params] = useSearchParams()
  const target = safeRedirect(params.get('weiter'))
  const [serverError, setServerError] = useState<string | null>(null)
  const [sentTo, setSentTo] = useState<string | null>(null)
  const form = useForm<RegisterValues>({ resolver: zodResolver(registerSchema) })

  if (loading) return <Container><Spinner /></Container>
  if (user) return <Navigate to={target} replace />

  if (sentTo) {
    return (
      <AuthCard title="Fast geschafft">
        <Notice tone="success">
          Wir haben dir eine E-Mail an <strong>{sentTo}</strong> geschickt. Bitte klicke auf den Link darin, um dein
          Konto zu bestätigen. Danach kannst du dich anmelden.
        </Notice>
        <p className="mt-4 text-sm text-muted">Keine E-Mail bekommen? Schau bitte auch im Spam-Ordner nach.</p>
      </AuthCard>
    )
  }

  const onSubmit = form.handleSubmit(async ({ displayName, email, password }) => {
    setServerError(null)
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { display_name: displayName },
        emailRedirectTo: `${window.location.origin}${target}`,
      },
    })
    if (error) return setServerError(errorMessage(error))
    // Aus Datenschutzgründen verrät Supabase nicht, ob die Adresse schon registriert ist.
    // Wir zeigen deshalb immer denselben Hinweis.
    setSentTo(email)
  })

  return (
    <AuthCard title="Registrieren" lead="Ein Konto brauchst du, um Stücke anzufragen.">
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        <TextField label="Dein Name" autoComplete="name" hint="So sprechen wir dich in E-Mails an." {...form.register('displayName')} error={form.formState.errors.displayName} />
        <TextField label="E-Mail-Adresse" type="email" autoComplete="email" {...form.register('email')} error={form.formState.errors.email} />
        <TextField label="Passwort" type="password" autoComplete="new-password" hint={`Mindestens ${MIN_PASSWORD_LENGTH} Zeichen.`} {...form.register('password')} error={form.formState.errors.password} />
        <TextField label="Passwort wiederholen" type="password" autoComplete="new-password" {...form.register('passwordRepeat')} error={form.formState.errors.passwordRepeat} />
        <p className="text-xs text-muted">
          Mit der Registrierung speichern wir deinen Namen und deine E-Mail-Adresse, um deine Anfragen zu bearbeiten.
          Mehr dazu in der{' '}
          <Link to="/datenschutz" className="underline">
            Datenschutzerklärung
          </Link>
          .
        </p>
        <FormError>{serverError}</FormError>
        <button type="submit" disabled={form.formState.isSubmitting} className={`${buttonClass()} w-full`}>
          {form.formState.isSubmitting ? 'Wird gesendet …' : 'Konto anlegen'}
        </button>
      </form>
      <p className="mt-6 text-sm">
        Schon registriert?{' '}
        <Link to={`/login?weiter=${encodeURIComponent(target)}`} className="font-medium text-accent hover:underline">
          Anmelden
        </Link>
      </p>
    </AuthCard>
  )
}

// ---------------------------------------------------------------- Passwort vergessen

export function ForgotPasswordPage() {
  const [sent, setSent] = useState(false)
  const [serverError, setServerError] = useState<string | null>(null)
  const form = useForm<ForgotPasswordValues>({ resolver: zodResolver(forgotPasswordSchema) })

  const onSubmit = form.handleSubmit(async ({ email }) => {
    setServerError(null)
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/passwort-neu`,
    })
    if (error) return setServerError(errorMessage(error))
    setSent(true)
  })

  return (
    <AuthCard title="Passwort vergessen" lead="Wir schicken dir einen Link, mit dem du ein neues Passwort festlegst.">
      {sent ? (
        <Notice tone="success">
          Falls es ein Konto mit dieser Adresse gibt, ist die E-Mail unterwegs. Bitte schau in dein Postfach.
        </Notice>
      ) : (
        <form onSubmit={onSubmit} noValidate className="space-y-4">
          <TextField label="E-Mail-Adresse" type="email" autoComplete="email" {...form.register('email')} error={form.formState.errors.email} />
          <FormError>{serverError}</FormError>
          <button type="submit" disabled={form.formState.isSubmitting} className={`${buttonClass()} w-full`}>
            Link senden
          </button>
        </form>
      )}
    </AuthCard>
  )
}

// ---------------------------------------------------------------- Neues Passwort

export function NewPasswordPage() {
  const { user, loading } = useAuth()
  const navigate = useNavigate()
  const [serverError, setServerError] = useState<string | null>(null)
  const form = useForm<NewPasswordValues>({ resolver: zodResolver(newPasswordSchema) })

  if (loading) return <Container><Spinner /></Container>

  // Der Link aus der E-Mail meldet die Person automatisch an. Ohne Anmeldung ist der Link ungültig.
  if (!user) {
    return (
      <AuthCard title="Neues Passwort">
        <Notice tone="warning">
          Der Link ist abgelaufen oder ungültig.{' '}
          <Link to="/passwort-vergessen" className="font-medium underline">
            Neuen Link anfordern
          </Link>
        </Notice>
      </AuthCard>
    )
  }

  const onSubmit = form.handleSubmit(async ({ password }) => {
    setServerError(null)
    const { error } = await supabase.auth.updateUser({ password })
    if (error) return setServerError(errorMessage(error))
    navigate('/konto', { replace: true, state: { notice: 'Dein Passwort wurde geändert.' } })
  })

  return (
    <AuthCard title="Neues Passwort">
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        <TextField label="Neues Passwort" type="password" autoComplete="new-password" hint={`Mindestens ${MIN_PASSWORD_LENGTH} Zeichen.`} {...form.register('password')} error={form.formState.errors.password} />
        <TextField label="Passwort wiederholen" type="password" autoComplete="new-password" {...form.register('passwordRepeat')} error={form.formState.errors.passwordRepeat} />
        <FormError>{serverError}</FormError>
        <button type="submit" disabled={form.formState.isSubmitting} className={`${buttonClass()} w-full`}>
          Passwort speichern
        </button>
      </form>
    </AuthCard>
  )
}
