import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useSearchParams } from 'react-router'
import { buttonClass } from '../components/classes'
import { FormError, Notice, TextAreaField, TextField } from '../components/form'
import { ButtonLink, Container, PageTitle } from '../components/ui'
import { site } from '../content/site'
import { useAuth } from '../features/auth/useAuth'
import { contactSchema, type ContactValues } from '../features/contact/schema'
import { productQuery } from '../features/products/api'
import { errorMessage } from '../lib/errors'
import { callFunction } from '../lib/functions'

/** /kontakt bzw. /kontakt?stueck=<slug> für „Frage zu diesem Stück“ */
export function ContactPage() {
  const [params] = useSearchParams()
  const slug = params.get('stueck')
  const product = useQuery({ ...productQuery(slug ?? ''), enabled: Boolean(slug) })
  const { user, profile, loading } = useAuth()

  return (
    <Container className="max-w-2xl">
      <title>{`Kontakt · ${site.name}`}</title>
      <PageTitle lead="Du hast eine Frage, suchst etwas Bestimmtes oder möchtest uns etwas sagen? Schreib uns!">
        Kontakt
      </PageTitle>
      {/* Erst rendern, wenn klar ist, ob jemand angemeldet ist – dann sind Name und E-Mail vorausgefüllt */}
      {!loading && (
        <ContactForm
          key={user?.id ?? 'gast'}
          defaults={{ name: profile?.display_name ?? '', email: user?.email ?? '' }}
          product={product.data ? { id: product.data.id, title: product.data.title, slug: product.data.slug } : null}
        />
      )}
    </Container>
  )
}

function ContactForm({
  defaults,
  product,
}: {
  defaults: { name: string; email: string }
  product: { id: string; title: string; slug: string } | null
}) {
  // Zeitpunkt, an dem das Formular erschien (Spam-Schutz: Mindest-Ausfüllzeit)
  const [startedAt] = useState(() => Date.now())
  const [website, setWebsite] = useState('') // verstecktes Feld gegen Bots
  const form = useForm<ContactValues>({
    resolver: zodResolver(contactSchema),
    defaultValues: { ...defaults, subject: '', message: '' },
  })
  const send = useMutation({
    mutationFn: (values: ContactValues) =>
      callFunction('contact-submit', {
        ...values,
        productId: product?.id,
        website,
        elapsedMs: Date.now() - startedAt,
      }),
  })

  if (send.isSuccess) {
    return (
      <div className="space-y-6">
        <Notice tone="success">Danke für deine Nachricht! Wir melden uns so bald wie möglich per E-Mail bei dir.</Notice>
        <ButtonLink to="/stuecke" variant="secondary">
          Weiter stöbern
        </ButtonLink>
      </div>
    )
  }

  const errors = form.formState.errors
  return (
    <form onSubmit={form.handleSubmit((values) => send.mutate(values))} noValidate className="space-y-4 rounded-xl border border-line bg-card p-6">
      {product && (
        <p className="rounded-lg bg-sale-soft/60 p-3 text-sm">
          Deine Frage zum Stück:{' '}
          <Link to={`/stuecke/${product.slug}`} className="font-medium underline">
            {product.title}
          </Link>
        </p>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label="Name" autoComplete="name" {...form.register('name')} error={errors.name} />
        <TextField label="E-Mail-Adresse" type="email" autoComplete="email" {...form.register('email')} error={errors.email} />
      </div>
      <TextField
        label="Betreff"
        placeholder={product ? `Frage zu „${product.title}“` : 'z. B. Habt ihr auch Weingläser?'}
        {...form.register('subject')}
        error={errors.subject}
      />
      <TextAreaField label="Nachricht" rows={6} {...form.register('message')} error={errors.message} />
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
      <p className="text-xs text-muted">
        Wir verwenden deine Angaben nur, um dir zu antworten.{' '}
        <Link to="/datenschutz" className="underline">
          Datenschutz
        </Link>
      </p>
      <FormError>{send.isError ? errorMessage(send.error) : null}</FormError>
      <button type="submit" disabled={send.isPending} className={buttonClass()}>
        {send.isPending ? 'Wird gesendet …' : 'Nachricht senden'}
      </button>
    </form>
  )
}
