import { NavLink, Outlet } from 'react-router'
import { Container } from '../../components/ui'
import { site } from '../../content/site'

const TABS = [
  { to: '/admin', label: 'Übersicht', end: true },
  { to: '/admin/anfragen', label: 'Anfragen' },
  { to: '/admin/stuecke', label: 'Stücke' },
  { to: '/admin/kategorien', label: 'Kategorien' },
  { to: '/admin/blog', label: 'Blog' },
  { to: '/admin/newsletter', label: 'Newsletter' },
  { to: '/admin/nachrichten', label: 'Nachrichten' },
  { to: '/admin/spenden', label: 'Spenden' },
]

/** Rahmen des Admin-Bereichs. Zugriff nur mit Rolle admin (RequireAuth im Router + RLS in der Datenbank). */
export function AdminLayout() {
  return (
    <Container>
      <title>{`Admin · ${site.name}`}</title>
      <div className="mb-8 flex flex-wrap items-baseline justify-between gap-2">
        <h1 className="text-3xl font-semibold">Verwaltung</h1>
        <p className="text-sm text-muted">Nur für dich sichtbar</p>
      </div>
      <nav aria-label="Admin-Bereich" className="-mx-4 mb-8 overflow-x-auto border-b border-line px-4">
        <ul className="flex gap-1">
          {TABS.map((tab) => (
            <li key={tab.to}>
              <NavLink
                to={tab.to}
                end={tab.end}
                className={({ isActive }) =>
                  `block whitespace-nowrap border-b-2 px-3 py-2 text-sm font-medium ${
                    isActive ? 'border-accent text-accent' : 'border-transparent text-muted hover:text-ink'
                  }`
                }
              >
                {tab.label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
      <Outlet />
    </Container>
  )
}
