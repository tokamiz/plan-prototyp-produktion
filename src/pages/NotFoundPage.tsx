import { ButtonLink, Container } from '../components/ui'

export function NotFoundPage({ what = 'Diese Seite' }: { what?: string }) {
  return (
    <Container className="py-16 text-center">
      <title>Nicht gefunden · Ein freundlicher Flohmarkt</title>
      <p className="font-display text-6xl text-accent">404</p>
      <h1 className="mt-4 text-3xl font-semibold">{what} wurde nicht gefunden</h1>
      <p className="mt-2 text-muted">Vielleicht hat sich die Adresse geändert.</p>
      <div className="mt-8">
        <ButtonLink to="/stuecke">Zu den Stücken</ButtonLink>
      </div>
    </Container>
  )
}
