import { createBrowserRouter } from 'react-router'
import { Layout } from './components/Layout'
import { RouteError } from './components/RouteError'
import { HomePage } from './pages/HomePage'

/**
 * Alle Seiten der App. Übersicht: docs/08-seiten.md
 * Außer der Startseite werden die Seiten erst beim ersten Aufruf geladen (kleinerer Start-Download).
 */
export const router = createBrowserRouter([
  {
    Component: Layout,
    ErrorBoundary: RouteError,
    children: [
      { path: '/', Component: HomePage },
      { path: '/stuecke', lazy: async () => ({ Component: (await import('./pages/ProductsPage')).ProductsPage }) },
      {
        path: '/stuecke/:slug',
        lazy: async () => ({ Component: (await import('./pages/ProductDetailPage')).ProductDetailPage }),
      },
      { path: '/korb', lazy: async () => ({ Component: (await import('./pages/CartPage')).CartPage }) },
      { path: '/news', lazy: async () => ({ Component: (await import('./pages/NewsPages')).NewsPage }) },
      { path: '/news/:slug', lazy: async () => ({ Component: (await import('./pages/NewsPages')).PostPage }) },
      { path: '/impressum', lazy: async () => ({ Component: (await import('./pages/LegalPages')).ImpressumPage }) },
      { path: '/datenschutz', lazy: async () => ({ Component: (await import('./pages/LegalPages')).DatenschutzPage }) },
      { path: '*', lazy: async () => ({ Component: (await import('./pages/NotFoundPage')).NotFoundPage }) },
    ],
  },
])
