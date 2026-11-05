import { useQuery } from '@tanstack/react-query'
import { useSearchParams } from 'react-router'
import { Notice } from '../components/form'
import { ButtonLink, Container, PageTitle, Spinner } from '../components/ui'
import { site } from '../content/site'
import { errorMessage } from '../lib/errors'
import { callFunction } from '../lib/functions'

/**
 * Ziel der Links aus den E-Mails. Die Seite ruft die passende Edge Function auf
 * und zeigt das Ergebnis. Doppelte Klicks schaden nicht.
 */
function TokenPage({ fn, title, success }: { fn: string; title: string; success: string }) {
  const [params] = useSearchParams()
  const token = params.get('token') ?? ''
  const result = useQuery({
    queryKey: [fn, token],
    queryFn: () => callFunction(fn, { token }),
    retry: false,
    staleTime: Infinity,
  })

  return (
    <Container className="max-w-xl">
      <title>{`${title} · ${site.name}`}</title>
      <PageTitle>{title}</PageTitle>
      {result.isPending ? (
        <Spinner />
      ) : result.isError ? (
        <Notice tone="warning">{errorMessage(result.error)}</Notice>
      ) : (
        <Notice tone="success">{success}</Notice>
      )}
      <div className="mt-8">
        <ButtonLink to="/stuecke">Zu den Stücken</ButtonLink>
      </div>
    </Container>
  )
}

export const NewsletterConfirmPage = () => (
  <TokenPage
    fn="newsletter-confirm"
    title="Newsletter"
    success="Danke! Deine Anmeldung ist bestätigt. Ab jetzt erfährst du als Erstes von neuen Stücken."
  />
)

export const NewsletterUnsubscribePage = () => (
  <TokenPage
    fn="newsletter-unsubscribe"
    title="Newsletter abbestellen"
    success="Du bist abgemeldet und bekommst keinen Newsletter mehr. Schade – du kannst dich jederzeit wieder anmelden."
  />
)
