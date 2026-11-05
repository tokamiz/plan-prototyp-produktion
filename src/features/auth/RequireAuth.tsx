import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router'
import { Container, Spinner } from '../../components/ui'
import { loginLink, useAuth } from './useAuth'

/**
 * Geschützte Seite: ohne Login geht es zur Anmeldung und danach zurück.
 * Mit `admin` nur für die Rolle admin.
 * Hinweis: Das ist Bedienkomfort. Die eigentliche Sicherheit liegt in den
 * Zugriffsregeln der Datenbank (Row Level Security), siehe docs/04-architektur.md.
 */
export function RequireAuth({ children, admin = false }: { children: ReactNode; admin?: boolean }) {
  const { loading, user, isAdmin } = useAuth()
  const location = useLocation()

  if (loading) {
    return (
      <Container>
        <Spinner />
      </Container>
    )
  }
  if (!user) return <Navigate to={loginLink(location.pathname + location.search)} replace />
  if (admin && !isAdmin) return <Navigate to="/" replace />
  return children
}
