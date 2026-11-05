import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router'
import { buttonClass } from '../components/classes'
import { FormError, Notice, TextField } from '../components/form'
import { Container, PageTitle, Spinner } from '../components/ui'
import { site } from '../content/site'
import {
  forgotPasswordSchema,
  loginSchema,
  newPasswordSchema,
  registerSchema,
  type ForgotPasswordValues,
  type LoginValues,
  type NewPasswordValues,
  type RegisterValues,
} from '../features/auth/schemas'
import { PasswordChecklist } from '../features/auth/PasswordChecklist'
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
  // Adresse, die noch nicht bestätigt ist → Knopf „Bestätigungsmail erneut senden“
  const [unconfirmed, setUnconfirmed] = useState<string | null>(null)
  const form = useForm<LoginValues>({ resolver: zodResolver(loginSchema) })

  if (loading) return <Container><Spinner /></Container>
  if (user) return <Navigate to={target} replace />

  const onSubmit = form.handleSubmit(async (values) => {
    setServerError(null)
    setUnconfirmed(null)
    const { error } = await supabase.auth.signInWithPassword(values)
    if (error) {
      if (error.code === 'email_not_confirmed') setUnconfirmed(values.email)
      return setServerError(errorMessage(error))
    }
    navigate(target, { replace: true })
  })

  return (
    <AuthCard title="Anmelden" lead="Mit einem Konto kannst du Stücke anfragen und dich auf Wartelisten setzen.">
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        <TextField label="E-Mail-Adresse" type="email" autoComplete="email" {...form.register('email')} error={form.formState.errors.email} />
        <TextField label="Passwort" type="password" autoComplete="current-password" {...form.register('password')} error={form.formState.errors.password} />
        <FormError>{serverError}</FormError>
        {unconfirmed && <ResendConfirmation email={unconfirmed} target={target} />}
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
  const form = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { displayName: '', email: '', password: '', passwordRepeat: '', newsletter: false },
  })
  const registerPassword = useWatch({ control: form.control, name: 'password' }) ?? ''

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
        <div className="mt-2">
          <ResendConfirmation email={sentTo} target={target} />
        </div>
        {import.meta.env.DEV && <LocalMailHint />}
      </AuthCard>
    )
  }

  const onSubmit = form.handleSubmit(async ({ displayName, email, password, newsletter }) => {
    setServerError(null)
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        // newsletter: wird erst wirksam, wenn die E-Mail-Adresse bestätigt ist (Datenbank-Trigger, E68)
        data: { display_name: displayName, newsletter },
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
        <div>
          <TextField label="Passwort" type="password" autoComplete="new-password" aria-describedby="passwort-regeln" {...form.register('password')} error={form.formState.errors.password} />
          <PasswordChecklist id="passwort-regeln" value={registerPassword} />
        </div>
        <TextField label="Passwort wiederholen" type="password" autoComplete="new-password" {...form.register('passwordRepeat')} error={form.formState.errors.passwordRepeat} />
        <label className="flex items-start gap-2 text-sm">
          <input type="checkbox" {...form.register('newsletter')} className="mt-0.5 size-4 accent-accent" />
          <span>
            Ja, ich möchte den Newsletter bekommen und erfahren, wenn neue Stücke dazukommen. (Freiwillig, jederzeit
            abbestellbar.)
          </span>
        </label>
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

/** Bestätigungsmail erneut anfordern (z. B. im Spam verschwunden oder abgelaufen) */
function ResendConfirmation({ email, target }: { email: string; target: string }) {
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle')
  const [error, setError] = useState<string | null>(null)

  if (state === 'sent') {
    return <p className="text-sm text-gift">✓ Wir haben dir die Bestätigungsmail noch einmal geschickt.</p>
  }
  return (
    <div className="space-y-2">
      <button
        type="button"
        disabled={state === 'sending'}
        onClick={async () => {
          setState('sending')
          const { error: resendError } = await supabase.auth.resend({
            type: 'signup',
            email,
            options: { emailRedirectTo: `${window.location.origin}${target}` },
          })
          if (resendError) {
            setError(errorMessage(resendError))
            setState('error')
          } else {
            setState('sent')
          }
        }}
        className="text-sm font-medium text-accent underline-offset-2 hover:underline"
      >
        {state === 'sending' ? 'Wird gesendet …' : 'Bestätigungsmail erneut senden'}
      </button>
      {error && <FormError>{error}</FormError>}
    </div>
  )
}

/** Nur in der lokalen Entwicklung sichtbar: dort landen alle Mails im Test-Postfach Mailpit */
function LocalMailHint() {
  return (
    <p className="mt-4 rounded-lg border border-dashed border-amber-300 bg-amber-50 p-3 text-sm">
      <strong>Lokale Entwicklung:</strong> Es werden keine echten E-Mails verschickt. Die Mail liegt im Test-Postfach{' '}
      <a href="http://127.0.0.1:54324" target="_blank" rel="noreferrer" className="underline">
        Mailpit
      </a>
      .
    </p>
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
        <>
          <Notice tone="success">
            Falls es ein Konto mit dieser Adresse gibt, ist die E-Mail unterwegs. Bitte schau in dein Postfach.
          </Notice>
          {import.meta.env.DEV && <LocalMailHint />}
        </>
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
  const form = useForm<NewPasswordValues>({ resolver: zodResolver(newPasswordSchema), defaultValues: { password: '', passwordRepeat: '' } })
  const newPassword = useWatch({ control: form.control, name: 'password' }) ?? ''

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
        <div>
          <TextField label="Neues Passwort" type="password" autoComplete="new-password" aria-describedby="passwort-regeln" {...form.register('password')} error={form.formState.errors.password} />
          <PasswordChecklist id="passwort-regeln" value={newPassword} />
        </div>
        <TextField label="Passwort wiederholen" type="password" autoComplete="new-password" {...form.register('passwordRepeat')} error={form.formState.errors.passwordRepeat} />
        <FormError>{serverError}</FormError>
        <button type="submit" disabled={form.formState.isSubmitting} className={`${buttonClass()} w-full`}>
          Passwort speichern
        </button>
      </form>
    </AuthCard>
  )
}
