import { useQuery } from '@tanstack/react-query'
import { ButtonLink, Container, ErrorMessage, PageTitle, Spinner } from '../components/ui'
import { site } from '../content/site'
import { donationRecipientsQuery } from '../features/orders/api'

/** /ueber-uns – Texte in src/content/site.ts, Organisationen aus der Datenbank */
export function AboutPage() {
  return (
    <Container className="max-w-3xl">
      <title>{`${site.about.title} · ${site.name}`}</title>
      <PageTitle>{site.about.title}</PageTitle>

      <div className="space-y-4 text-lg text-ink/85">
        {site.about.paragraphs.map((paragraph) => (
          <p key={paragraph}>{paragraph}</p>
        ))}
      </div>

      <section aria-labelledby="so-gehts" className="mt-12">
        <h2 id="so-gehts" className="text-2xl font-semibold">
          So funktioniert's
        </h2>
        <ol className="mt-4 space-y-3">
          {site.steps.map((step, index) => (
            <li key={step} className="flex gap-3">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-accent font-display text-white">
                {index + 1}
              </span>
              <span className="pt-1">{step}</span>
            </li>
          ))}
        </ol>
      </section>

      <Organisations />

      <div className="mt-12">
        <ButtonLink to="/stuecke">Stücke ansehen</ButtonLink>
      </div>
    </Container>
  )
}

function Organisations() {
  const recipients = useQuery(donationRecipientsQuery())
  // Alle Empfänger: „Direkt an uns“ (Besitzer) und die ausgewählten Organisationen
  const all = recipients.data ?? []

  if (recipients.isSuccess && all.length === 0) return null

  return (
    <section aria-labelledby="spenden" className="mt-12">
      <h2 id="spenden" className="text-2xl font-semibold">
        Wen du mit einer Spende unterstützen kannst
      </h2>
      <p className="mt-2 text-muted">
        Bei Stücken „gegen Spende“ entscheidest du, wohin dein Betrag geht – an eine dieser Organisationen oder direkt
        an uns.
      </p>
      <div className="mt-4">
        {recipients.isPending ? (
          <Spinner />
        ) : recipients.isError ? (
          <ErrorMessage error={recipients.error} retry={() => recipients.refetch()} />
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2">
            {all.map((org) => (
              <li
                key={org.id}
                className={`rounded-xl border p-5 ${org.is_direct ? 'border-accent/40 bg-sale-soft/40' : 'border-line bg-card'}`}
              >
                <p className="font-medium">{org.name}</p>
                {org.description && <p className="mt-1 text-sm text-muted">{org.description}</p>}
                {org.donation_url && (
                  <a href={org.donation_url} target="_blank" rel="noreferrer" className="mt-2 inline-block text-sm text-accent underline">
                    Zur Spendenseite
                  </a>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}
