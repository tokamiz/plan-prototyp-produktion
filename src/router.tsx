import { createBrowserRouter } from 'react-router'
import { Layout } from './components/Layout'
import { RouteError } from './components/RouteError'
import { RequireAuth } from './features/auth/RequireAuth'
import { HomePage } from './pages/HomePage'
import { NotFoundPage } from './pages/NotFoundPage'

/**
 * Alle Seiten der App. Übersicht: docs/08-seiten.md
 * Außer der Startseite werden die Seiten erst beim ersten Aufruf geladen (kleinerer Start-Download).
 */
export const router = createBrowserRouter([
  {
    Component: Layout,
    ErrorBoundary: RouteError,
    // Wird beim direkten Aufruf einer nachgeladenen Seite kurz angezeigt
    HydrateFallback: () => null,
    children: [
      { path: '/', Component: HomePage },
      { path: '/stuecke', lazy: async () => ({ Component: (await import('./pages/ProductsPage')).ProductsPage }) },
      {
        path: '/stuecke/:slug',
        lazy: async () => ({ Component: (await import('./pages/ProductDetailPage')).ProductDetailPage }),
      },
      { path: '/ueber-uns', lazy: async () => ({ Component: (await import('./pages/AboutPage')).AboutPage }) },
      { path: '/kontakt', lazy: async () => ({ Component: (await import('./pages/ContactPage')).ContactPage }) },
      {
        path: '/newsletter/bestaetigen',
        lazy: async () => ({ Component: (await import('./pages/NewsletterPages')).NewsletterConfirmPage }),
      },
      {
        path: '/newsletter/abmelden',
        lazy: async () => ({ Component: (await import('./pages/NewsletterPages')).NewsletterUnsubscribePage }),
      },
      { path: '/korb', lazy: async () => ({ Component: (await import('./pages/CartPage')).CartPage }) },
      { path: '/login', lazy: async () => ({ Component: (await import('./pages/AuthPages')).LoginPage }) },
      { path: '/registrieren', lazy: async () => ({ Component: (await import('./pages/AuthPages')).RegisterPage }) },
      {
        path: '/passwort-vergessen',
        lazy: async () => ({ Component: (await import('./pages/AuthPages')).ForgotPasswordPage }),
      },
      { path: '/passwort-neu', lazy: async () => ({ Component: (await import('./pages/AuthPages')).NewPasswordPage }) },
      {
        path: '/konto',
        lazy: async () => {
          const { AccountPage } = await import('./pages/AccountPage')
          return { Component: () => <RequireAuth><AccountPage /></RequireAuth> }
        },
      },
      { path: '/news', lazy: async () => ({ Component: (await import('./pages/NewsPages')).NewsPage }) },
      { path: '/news/:slug', lazy: async () => ({ Component: (await import('./pages/NewsPages')).PostPage }) },
      { path: '/impressum', lazy: async () => ({ Component: (await import('./pages/LegalPages')).ImpressumPage }) },
      { path: '/datenschutz', lazy: async () => ({ Component: (await import('./pages/LegalPages')).DatenschutzPage }) },
      {
        // Admin-Bereich: nur Rolle admin (zusätzlich geschützt durch RLS in der Datenbank)
        path: '/admin',
        lazy: async () => {
          const { AdminLayout } = await import('./features/admin/AdminLayout')
          return { Component: () => <RequireAuth admin><AdminLayout /></RequireAuth> }
        },
        children: [
          { index: true, lazy: async () => ({ Component: (await import('./pages/admin/AdminDashboardPage')).AdminDashboardPage }) },
          { path: 'anfragen', lazy: async () => ({ Component: (await import('./pages/admin/AdminOrdersPage')).AdminOrdersPage }) },
          { path: 'stuecke', lazy: async () => ({ Component: (await import('./pages/admin/AdminProductsPage')).AdminProductsPage }) },
          {
            path: 'stuecke/:id',
            lazy: async () => ({ Component: (await import('./pages/admin/AdminProductEditPage')).AdminProductEditPage }),
          },
          {
            path: 'kategorien',
            lazy: async () => ({ Component: (await import('./pages/admin/AdminCategoriesPage')).AdminCategoriesPage }),
          },
          { path: 'blog', lazy: async () => ({ Component: (await import('./pages/admin/AdminPostsPage')).AdminPostsPage }) },
          { path: 'blog/:id', lazy: async () => ({ Component: (await import('./pages/admin/AdminPostEditPage')).AdminPostEditPage }) },
          {
            path: 'newsletter',
            lazy: async () => ({ Component: (await import('./pages/admin/AdminNewsletterPage')).AdminNewsletterPage }),
          },
          {
            path: 'newsletter/neu',
            lazy: async () => ({ Component: (await import('./pages/admin/AdminNewsletterNewPage')).AdminNewsletterNewPage }),
          },
          {
            path: 'newsletter/:id',
            lazy: async () => ({
              Component: (await import('./pages/admin/AdminNewsletterDetailPage')).AdminNewsletterDetailPage,
            }),
          },
          {
            path: 'nachrichten',
            lazy: async () => ({ Component: (await import('./pages/admin/AdminMessagesPage')).AdminMessagesPage }),
          },
          { path: 'spenden', lazy: async () => ({ Component: (await import('./pages/admin/AdminDonationsPage')).AdminDonationsPage }) },
        ],
      },
      { path: '*', Component: () => <NotFoundPage /> },
    ],
  },
])
