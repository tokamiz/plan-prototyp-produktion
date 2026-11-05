import { useMutation } from '@tanstack/react-query'
import { useState } from 'react'
import { Link } from 'react-router'
import { buttonClass, fieldClass } from '../../components/classes'
import { FormError, Notice } from '../../components/form'
import { errorMessage } from '../../lib/errors'
import { callFunction } from '../../lib/functions'

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/

/** Newsletter-Anmeldung mit Double-Opt-in (E-Mail mit Bestätigungslink) */
export function NewsletterForm() {
  const [email, setEmail] = useState('')
  const [website, setWebsite] = useState('') // verstecktes Feld gegen Bots
  const [touched, setTouched] = useState(false)
  const subscribe = useMutation({
    mutationFn: () => callFunction('newsletter-subscribe', { email: email.trim(), website }),
  })

  if (subscribe.isSuccess) {
    return (
      <Notice tone="success">
        Fast geschafft! Wir haben dir eine E-Mail geschickt. Bitte klicke auf den Link darin, um die Anmeldung zu
        bestätigen.
        {import.meta.env.DEV && (
          <span className="mt-2 block text-ink">
            Lokal: Die Mail liegt in{' '}
            <a href="http://127.0.0.1:54324" target="_blank" rel="noreferrer" className="underline">
              Mailpit
            </a>
            .
          </span>
        )}
      </Notice>
    )
  }

  const invalid = touched && !EMAIL.test(email.trim())

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault()
        setTouched(true)
        if (EMAIL.test(email.trim())) subscribe.mutate()
      }}
      className="space-y-3"
    >
      <div className="flex flex-col gap-3 sm:flex-row">
        <label className="flex-1">
          <span className="sr-only">E-Mail-Adresse</span>
          <input
            type="email"
            autoComplete="email"
            placeholder="deine@email.de"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            aria-invalid={invalid || undefined}
            className={`${fieldClass} aria-[invalid=true]:border-red-500`}
          />
        </label>
        {/* Für Menschen unsichtbar; Bots füllen es aus und werden ignoriert */}
        <input
          type="text"
          name="website"
          tabIndex={-1}
          autoComplete="off"
          aria-hidden="true"
          value={website}
          onChange={(e) => setWebsite(e.target.value)}
          className="hidden"
        />
        <button type="submit" disabled={subscribe.isPending} className={buttonClass()}>
          {subscribe.isPending ? 'Wird gesendet …' : 'Anmelden'}
        </button>
      </div>
      {invalid && <p className="text-sm text-red-700">Bitte gib eine gültige E-Mail-Adresse ein.</p>}
      <FormError>{subscribe.isError ? errorMessage(subscribe.error) : null}</FormError>
      <p className="text-xs text-muted">
        Du bekommst eine E-Mail mit einem Bestätigungslink. Abmelden geht jederzeit mit einem Klick.{' '}
        <Link to="/datenschutz" className="underline">
          Datenschutz
        </Link>
      </p>
    </form>
  )
}
