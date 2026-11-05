import { Link, NavLink, Outlet, ScrollRestoration } from 'react-router'
import { site } from '../content/site'
import { useAuth } from '../features/auth/useAuth'
import { useCart } from '../features/cart/cart'
import { Container } from './ui'

const NAV = [
  { to: '/stuecke', label: 'Stücke' },
  { to: '/news', label: 'News' },
]

function navClass({ isActive }: { isActive: boolean }) {
  return `rounded-full px-3 py-1.5 text-sm font-medium transition-colors ${
    isActive ? 'bg-sale-soft text-accent' : 'text-ink hover:text-accent'
  }`
}

export function Layout() {
  const cartItems = useCart()
  const { user, loading } = useAuth()

  return (
    <div className="flex min-h-dvh flex-col">
      <a href="#inhalt" className="sr-only focus:not-sr-only focus:absolute focus:p-3">
        Zum Inhalt springen
      </a>

      <header className="sticky top-0 z-10 border-b border-line bg-paper/90 backdrop-blur">
        <Container className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 py-3">
          <Link to="/" className="font-display text-xl font-semibold text-ink hover:text-accent">
            {site.name}
          </Link>
          <nav aria-label="Hauptnavigation" className="flex items-center gap-1">
            {NAV.map((item) => (
              <NavLink key={item.to} to={item.to} className={navClass}>
                {item.label}
              </NavLink>
            ))}
            <NavLink to="/korb" className={navClass} aria-label={`Korb, ${cartItems.length} Stücke`}>
              Korb
              {cartItems.length > 0 && (
                <span className="ml-1.5 rounded-full bg-accent px-1.5 py-0.5 text-xs text-white">
                  {cartItems.length}
                </span>
              )}
            </NavLink>
            {!loading && (
              <NavLink to={user ? '/konto' : '/login'} className={navClass}>
                {user ? 'Mein Konto' : 'Anmelden'}
              </NavLink>
            )}
          </nav>
        </Container>
      </header>

      <main id="inhalt" className="flex-1 py-10">
        <Outlet />
      </main>

      <footer className="border-t border-line py-8 text-sm text-muted">
        <Container className="flex flex-wrap items-center justify-between gap-4">
          <p>
            {site.name} · {site.slogan}
          </p>
          <nav aria-label="Rechtliches" className="flex gap-4">
            <Link to="/impressum" className="hover:text-accent">
              Impressum
            </Link>
            <Link to="/datenschutz" className="hover:text-accent">
              Datenschutz
            </Link>
          </nav>
        </Container>
      </footer>

      <ScrollRestoration />
    </div>
  )
}
