import { useState } from 'react'
import { Link, NavLink, Outlet, ScrollRestoration } from 'react-router'
import { site } from '../content/site'
import { hasStoredSession, useAuth } from '../features/auth/useAuth'
import { useCart } from '../features/cart/cart'
import { AccountMenu } from './AccountMenu'
import { Container } from './ui'

const NAV = [
  { to: '/stuecke', label: 'Stücke' },
  { to: '/news', label: 'News' },
  { to: '/ueber-uns', label: 'Über uns' },
  { to: '/kontakt', label: 'Kontakt' },
]

function navClass({ isActive }: { isActive: boolean }) {
  return `whitespace-nowrap rounded-full px-3 py-1.5 text-sm font-medium transition-colors ${
    isActive ? 'bg-sale-soft text-accent' : 'text-ink hover:text-accent'
  }`
}

function mobileNavClass({ isActive }: { isActive: boolean }) {
  return `block rounded-lg px-3 py-3 text-base font-medium ${isActive ? 'bg-sale-soft text-accent' : 'text-ink'}`
}

export function Layout() {
  const cartItems = useCart()
  const { user, loading, isAdmin } = useAuth()
  const [menuOpen, setMenuOpen] = useState(false)
  const closeMenu = () => setMenuOpen(false)
  // Beim ersten Laden: angemeldet? → Platz für den Kreis, sonst für „Anmelden“ reservieren
  const [expectSignedIn] = useState(hasStoredSession)

  const accountLink = loading ? null : { to: user ? '/konto' : '/login', label: user ? 'Mein Konto' : 'Anmelden' }
  // Korb: am Handy nur Symbol mit Anzahl, ab Tablet-Breite Symbol + „Korb“ (E76)
  const cartLink = (
    <NavLink
      to="/korb"
      onClick={closeMenu}
      className={(state) => `${navClass(state)} relative inline-flex items-center gap-1.5 max-md:px-2`}
      aria-label={`Korb, ${cartItems.length === 1 ? '1 Stück' : `${cartItems.length} Stücke`}`}
    >
      <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M5 8h14l-1.2 11.1a2 2 0 0 1-2 1.9H8.2a2 2 0 0 1-2-1.9L5 8Z" />
        <path d="M9 8V6.5a3 3 0 0 1 6 0V8" />
      </svg>
      <span className="hidden md:inline">Korb</span>
      {cartItems.length > 0 && (
        <span className="absolute -top-0.5 right-0.5 flex min-w-4.5 items-center justify-center rounded-full bg-accent px-1 text-[11px] leading-4.5 font-semibold text-white md:static md:min-w-0 md:px-1.5 md:py-0.5 md:text-xs md:leading-none">
          {cartItems.length}
        </span>
      )}
    </NavLink>
  )

  return (
    <div className="flex min-h-dvh flex-col">
      <a href="#inhalt" className="sr-only focus:not-sr-only focus:absolute focus:p-3">
        Zum Inhalt springen
      </a>

      <header className="sticky top-0 z-10 border-b border-line bg-paper/90 backdrop-blur">
        <Container className="flex items-center justify-between gap-4 py-3">
          <Link to="/" onClick={closeMenu} className="font-display text-base leading-tight font-semibold text-ink hover:text-accent sm:text-xl">
            {site.name}
          </Link>

          {/* Breite Bildschirme: alle Punkte nebeneinander */}
          <nav aria-label="Hauptnavigation" className="hidden items-center gap-1 md:flex">
            {/* Ganz links: erscheint für Admins erst nach dem Laden, ohne die anderen Punkte zu verschieben */}
            {isAdmin && (
              <NavLink to="/admin" className={navClass}>
                Verwaltung
              </NavLink>
            )}
            {NAV.map((item) => (
              <NavLink key={item.to} to={item.to} className={navClass}>
                {item.label}
              </NavLink>
            ))}
            {cartLink}
            {/* Platz schon beim Laden reservieren, damit die anderen Punkte nicht nachrutschen */}
            {loading ? (
              <span aria-hidden="true" className={expectSignedIn ? 'ml-2 size-9' : 'min-w-28'} />
            ) : user ? (
              <span className="ml-2">
                <AccountMenu />
              </span>
            ) : (
              <NavLink to="/login" className={(state) => `${navClass(state)} min-w-28 text-center`}>
                Anmelden
              </NavLink>
            )}
          </nav>

          {/* Schmale Bildschirme: Korb immer sichtbar, Rest im aufklappbaren Menü */}
          <div className="flex items-center gap-0.5 md:hidden">
            {cartLink}
            {user && !loading && <AccountMenu onNavigate={closeMenu} />}
            <button
              type="button"
              onClick={() => setMenuOpen((open) => !open)}
              aria-expanded={menuOpen}
              aria-controls="mobile-menu"
              className="rounded-full p-1.5 text-ink hover:text-accent"
            >
              <span className="sr-only">{menuOpen ? 'Menü schließen' : 'Menü öffnen'}</span>
              <svg aria-hidden="true" viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                {menuOpen ? <path d="M6 6l12 12M18 6 6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
              </svg>
            </button>
          </div>
        </Container>

        {menuOpen && (
          <nav id="mobile-menu" aria-label="Hauptnavigation" className="border-t border-line md:hidden">
            <Container className="space-y-1 py-3">
              {NAV.map((item) => (
                <NavLink key={item.to} to={item.to} onClick={closeMenu} className={mobileNavClass}>
                  {item.label}
                </NavLink>
              ))}
              {isAdmin && (
                <NavLink to="/admin" onClick={closeMenu} className={mobileNavClass}>
                  Verwaltung
                </NavLink>
              )}
              {accountLink && (
                <NavLink to={accountLink.to} onClick={closeMenu} className={mobileNavClass}>
                  {accountLink.label}
                </NavLink>
              )}
            </Container>
          </nav>
        )}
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
