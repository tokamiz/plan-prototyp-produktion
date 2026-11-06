import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useLocation, useNavigate } from 'react-router'
import { buttonClass } from '../components/classes'
import { ConfirmButton } from '../components/ConfirmButton'
import { FormError, Notice } from '../components/form'
import { Container, EmptyState, ErrorMessage, OfferBadge, PageTitle, Spinner, StatusBadge } from '../components/ui'
import { site } from '../content/site'
import { useAuth } from '../features/auth/useAuth'
import { cancelMyOrder, myOrdersQuery, type MyOrder } from '../features/orders/api'
import { leaveWaitlist, myWaitlistQuery } from '../features/waitlist/api'
import { errorMessage } from '../lib/errors'
import { supabase } from '../lib/supabase'
import { ORDER_STATUS_LABELS, formatDate, formatPrice } from '../lib/format'

/** /konto – nur mit Login (RequireAuth im Router) */
export function AccountPage() {
  const { user, profile, isAdmin, signOut } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const notice = (location.state as { notice?: string } | null)?.notice

  return (
    <Container className="max-w-3xl">
      <title>{`Mein Konto · ${site.name}`}</title>
      <PageTitle lead={user?.email}>Hallo {profile?.display_name || 'du'}!</PageTitle>

      {isAdmin && (
        <div className="mb-8">
          <Notice>
            Du bist Admin.{' '}
            <Link to="/admin" className="font-medium text-accent underline">
              Zur Verwaltung
            </Link>
          </Notice>
        </div>
      )}

      {notice && (
        <div className="mb-8">
          <Notice tone="success">{notice}</Notice>
        </div>
      )}

      <section aria-labelledby="anfragen">
        <h2 id="anfragen" className="text-2xl font-semibold">
          Meine Anfragen
        </h2>
        <div className="mt-4">{user && <Orders userId={user.id} />}</div>
      </section>

      <section aria-labelledby="warteliste" className="mt-12">
        <h2 id="warteliste" className="text-2xl font-semibold">
          Meine Wartelisten
        </h2>
        <p className="mt-1 text-sm text-muted">Wird ein Stück wieder frei, bekommst du eine E-Mail.</p>
        <div className="mt-4">{user && <Waitlist userId={user.id} />}</div>
      </section>

      <section aria-labelledby="newsletter" className="mt-12">
        <h2 id="newsletter" className="text-2xl font-semibold">
          Newsletter
        </h2>
        <div className="mt-4">
          <NewsletterSetting />
        </div>
      </section>

      <div className="mt-12 border-t border-line pt-6">
        <button
          onClick={async () => {
            await signOut()
            navigate('/', { replace: true })
          }}
          className={buttonClass('secondary')}
        >
          Abmelden
        </button>
      </div>
    </Container>
  )
}

function Orders({ userId }: { userId: string }) {
  const orders = useQuery(myOrdersQuery(userId))
  if (orders.isPending) return <Spinner />
  if (orders.isError) return <ErrorMessage error={orders.error} retry={() => orders.refetch()} />
  if (orders.data.length === 0) {
    return (
      <EmptyState title="Noch keine Anfragen">
        <Link to="/stuecke" className="font-medium text-accent underline">
          Stücke ansehen
        </Link>
      </EmptyState>
    )
  }
  return (
    <ul className="space-y-4">
      {orders.data.map((order) => (
        <OrderCard key={order.id} order={order} />
      ))}
    </ul>
  )
}

const STATUS_STYLES: Record<MyOrder['status'], string> = {
  requested: 'bg-amber-100 text-amber-900',
  confirmed: 'bg-gift-soft text-gift',
  completed: 'bg-stone-200 text-stone-700',
  cancelled: 'bg-stone-100 text-stone-500',
}

function OrderCard({ order }: { order: MyOrder }) {
  const queryClient = useQueryClient()
  const cancel = useMutation({
    mutationFn: () => cancelMyOrder(order.id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['me'] })
      queryClient.invalidateQueries({ queryKey: ['products'] })
      queryClient.invalidateQueries({ queryKey: ['product'] })
    },
  })

  const open = order.status === 'requested' || order.status === 'confirmed'
  const recipient = order.donation_recipient
  const donationTotal = order.items.filter((i) => i.offer_type === 'donation').reduce((s, i) => s + i.amount_cents, 0)
  const saleTotal = order.items.filter((i) => i.offer_type === 'sale').reduce((s, i) => s + i.amount_cents, 0)

  return (
    <li className="rounded-xl border border-line bg-card p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${STATUS_STYLES[order.status]}`}>
          {ORDER_STATUS_LABELS[order.status]}
          {order.cancel_reason === 'expired' && ' (Abholfrist abgelaufen)'}
        </span>
        <span className="text-sm text-muted">Angefragt am {formatDate(order.created_at)}</span>
      </div>

      <ul className="mt-4 space-y-2">
        {order.items.map((item) => (
          <li key={item.id} className="flex flex-wrap items-center justify-between gap-2">
            <span className="flex items-center gap-2">
              <OfferBadge offer={item.offer_type} />
              {item.product ? (
                <Link to={`/stuecke/${item.product.slug}`} className="hover:text-accent">
                  {item.product_title}
                </Link>
              ) : (
                item.product_title
              )}
            </span>
            <span className="text-sm text-muted">{item.offer_type === 'gift' ? 'geschenkt' : formatPrice(item.amount_cents)}</span>
          </li>
        ))}
      </ul>

      {open && (
        <div className="mt-4 space-y-2 border-t border-line pt-4 text-sm">
          <p>
            <strong>Abholung bis {formatDate(order.pickup_until)}.</strong> Klappt das nicht? Bitte gib uns rechtzeitig
            Bescheid.
          </p>
          {saleTotal > 0 && <p>Zu bezahlen bei Übergabe: {formatPrice(saleTotal)}</p>}
          {recipient && donationTotal > 0 && (
            <p>
              Deine Spende von {formatPrice(donationTotal)} geht an <strong>{recipient.name}</strong>.{' '}
              {recipient.donation_url ? (
                order.status === 'confirmed' ? (
                  <a href={recipient.donation_url} target="_blank" rel="noreferrer" className="font-medium text-accent underline">
                    Jetzt spenden
                  </a>
                ) : (
                  'Den Link zum Spenden zeigen wir dir, sobald wir die Anfrage bestätigt haben.'
                )
              ) : (
                'Bezahlt wird bei der Übergabe.'
              )}
            </p>
          )}
        </div>
      )}

      {order.status === 'requested' && (
        <div className="mt-4">
          <ConfirmButton
            question="Anfrage wirklich stornieren? Die Stücke werden wieder freigegeben."
            confirmLabel="Ja, stornieren"
            danger
            onConfirm={() => cancel.mutate()}
            disabled={cancel.isPending}
            className="text-sm font-medium text-muted underline hover:text-accent"
          >
            Anfrage stornieren
          </ConfirmButton>
          <FormError>{cancel.isError ? errorMessage(cancel.error) : null}</FormError>
        </div>
      )}
    </li>
  )
}

/** Newsletter an- und abbestellen (Adresse des Kontos ist schon bestätigt) */
function NewsletterSetting() {
  const queryClient = useQueryClient()
  const status = useQuery({
    queryKey: ['me', 'newsletter'],
    queryFn: async () => {
      const { data, error } = await supabase.rpc('my_newsletter_status')
      if (error) throw error
      return data
    },
  })
  const toggle = useMutation({
    mutationFn: async (subscribe: boolean) => {
      const { data, error } = await supabase.rpc('set_my_newsletter', { p_subscribe: subscribe })
      if (error) throw error
      return data
    },
    onSuccess: (data) => queryClient.setQueryData(['me', 'newsletter'], data),
  })

  if (status.isPending) return <Spinner />
  if (status.isError) return <ErrorMessage error={status.error} retry={() => status.refetch()} />
  const subscribed = status.data === 'confirmed'

  return (
    <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-line bg-card p-5">
      <p>
        {subscribed
          ? 'Du bekommst den Newsletter und erfährst als Erstes von neuen Stücken.'
          : 'Möchtest du erfahren, wenn neue Stücke dazukommen?'}
      </p>
      <button
        onClick={() => toggle.mutate(!subscribed)}
        disabled={toggle.isPending}
        className={buttonClass(subscribed ? 'secondary' : 'primary')}
      >
        {subscribed ? 'Newsletter abbestellen' : 'Newsletter bestellen'}
      </button>
      <FormError>{toggle.isError ? errorMessage(toggle.error) : null}</FormError>
    </div>
  )
}

function Waitlist({ userId }: { userId: string }) {
  const queryClient = useQueryClient()
  const entries = useQuery(myWaitlistQuery(userId))
  const leave = useMutation({
    mutationFn: leaveWaitlist,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['me'] }),
  })

  if (entries.isPending) return <Spinner />
  if (entries.isError) return <ErrorMessage error={entries.error} retry={() => entries.refetch()} />
  if (entries.data.length === 0) return <p className="text-muted">Du stehst auf keiner Warteliste.</p>

  return (
    <ul className="divide-y divide-line rounded-xl border border-line bg-card">
      {entries.data.map((entry) => (
        <li key={entry.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
          {entry.product && (
            <span className="flex items-center gap-2">
              <Link to={`/stuecke/${entry.product.slug}`} className="font-medium hover:text-accent">
                {entry.product.title}
              </Link>
              <StatusBadge status={entry.product.status} />
            </span>
          )}
          <button
            onClick={() => leave.mutate(entry.id)}
            disabled={leave.isPending}
            className="text-sm text-muted underline hover:text-accent"
          >
            Austragen
          </button>
        </li>
      ))}
    </ul>
  )
}
