import { isRouteErrorResponse, useRouteError } from 'react-router'
import { NotFoundPage } from '../pages/NotFoundPage'
import { ButtonLink, Container } from './ui'

/** Letzte Rettung, falls beim Anzeigen einer Seite ein unerwarteter Fehler passiert */
export function RouteError() {
  const error = useRouteError()
  console.error(error)
  if (isRouteErrorResponse(error) && error.status === 404) return <NotFoundPage />
  return (
    <Container className="py-16 text-center">
      <h1 className="text-3xl font-semibold">Da ist etwas schiefgelaufen</h1>
      <p className="mt-2 text-muted">Bitte lade die Seite neu oder versuche es später noch einmal.</p>
      <div className="mt-8">
        <ButtonLink to="/">Zur Startseite</ButtonLink>
      </div>
    </Container>
  )
}
