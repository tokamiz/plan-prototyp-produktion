import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Link, useLocation, useParams } from 'react-router'
import { buttonClass } from '../components/classes'
import { ButtonLink, Container, ErrorMessage, OfferBadge, Spinner, StatusBadge } from '../components/ui'
import { FormError } from '../components/form'
import { site } from '../content/site'
import { loginLink, useAuth } from '../features/auth/useAuth'
import { cart, useCart } from '../features/cart/cart'
import { productQuery, waitlistLevelQuery } from '../features/products/api'
import { ProductImage } from '../features/products/ProductImage'
import { myOrdersQuery } from '../features/orders/api'
import { joinWaitlist, leaveWaitlist, myWaitlistQuery } from '../features/waitlist/api'
import { errorMessage } from '../lib/errors'
import type { WaitlistLevel } from '../lib/types'
import { CONDITION_LABELS, WAITLIST_LABELS, offerPriceText } from '../lib/format'
import { NotFoundPage } from './NotFoundPage'

export function ProductDetailPage() {
  const { slug = '' } = useParams()
  const product = useQuery(productQuery(slug))

  if (product.isPending) return <Container><Spinner /></Container>
  if (product.isError) return <Container><ErrorMessage error={product.error} retry={() => product.refetch()} /></Container>
  if (!product.data) return <NotFoundPage what="Dieses Stück" />

  const p = product.data

  return (
    <Container>
      <title>{`${p.title} · ${site.name}`}</title>
      <nav aria-label="Brotkrumen" className="mb-6 text-sm text-muted">
        <Link to="/stuecke" className="hover:text-accent">
          Stücke
        </Link>
        {p.category && (
          <>
            {' / '}
            <Link to={`/stuecke?kategorie=${p.category.slug}`} className="hover:text-accent">
              {p.category.name}
            </Link>
          </>
        )}
      </nav>

      <div className="grid gap-10 lg:grid-cols-2">
        <Gallery images={p.images} title={p.title} dimmed={p.status === 'given'} />

        <div>
          <div className="flex flex-wrap gap-2">
            <OfferBadge offer={p.offer_type} />
            <StatusBadge status={p.status} />
          </div>
          <h1 className="mt-3 text-3xl font-semibold sm:text-4xl">{p.title}</h1>
          <p className="mt-3 text-2xl text-accent">{offerPriceText(p.offer_type, p.price_cents)}</p>

          <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-3 text-sm">
            <div>
              <dt className="text-muted">Zustand</dt>
              <dd className="font-medium">{CONDITION_LABELS[p.condition]}</dd>
            </div>
            {p.era && (
              <div>
                <dt className="text-muted">Alter</dt>
                <dd className="font-medium">{p.era}</dd>
              </div>
            )}
          </dl>

          <div className="mt-8">
            <ProductAction productId={p.id} status={p.status} />
          </div>
          <p className="mt-4 text-sm">
            <Link to={`/kontakt?stueck=${p.slug}`} className="text-accent underline-offset-2 hover:underline">
              Frage zu diesem Stück?
            </Link>
          </p>

          {p.description && (
            <section className="mt-10">
              <h2 className="text-xl font-semibold">Beschreibung</h2>
              <p className="mt-2 whitespace-pre-line text-ink/90">{p.description}</p>
            </section>
          )}
          {p.story && (
            <section className="mt-8 rounded-xl bg-sale-soft/60 p-5">
              <h2 className="text-xl font-semibold">Die Geschichte dazu</h2>
              <p className="mt-2 whitespace-pre-line italic">{p.story}</p>
            </section>
          )}
          <p className="mt-8 text-xs text-muted">{site.privateSaleNote}</p>
        </div>
      </div>
    </Container>
  )
}

function ProductAction({ productId, status }: { productId: string; status: 'available' | 'reserved' | 'given' }) {
  const items = useCart()
  const inCart = items.some((i) => i.productId === productId)

  if (status === 'given') {
    return <p className="rounded-lg bg-stone-100 p-4 text-sm">Dieses Stück hat bereits ein neues Zuhause gefunden.</p>
  }

  if (status === 'reserved') {
    return <WaitlistInfo productId={productId} />
  }

  return inCart ? (
    <div className="flex flex-wrap items-center gap-3">
      <span className="text-sm font-medium text-gift">✓ Liegt in deinem Korb</span>
      <ButtonLink to="/korb" variant="secondary">
        Zum Korb
      </ButtonLink>
    </div>
  ) : (
    <button onClick={() => cart.add(productId)} className={buttonClass()}>
      In den Korb
    </button>
  )
}

function WaitlistInfo({ productId }: { productId: string }) {
  const { user } = useAuth()
  const location = useLocation()
  const level = useQuery(waitlistLevelQuery(productId))

  return (
    <div className="space-y-3 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm">
      <p className="font-medium">Dieses Stück ist gerade reserviert.</p>
      {user ? (
        <WaitlistAction productId={productId} userId={user.id} level={level.data} />
      ) : (
        <>
          {level.data && <p>{WAITLIST_LABELS[level.data]}</p>}
          <p>
            <Link to={loginLink(location.pathname)} className="font-medium text-accent underline">
              Melde dich an
            </Link>
            , um dich auf die Warteliste zu setzen. Wird das Stück wieder frei, bekommst du eine E-Mail.
          </p>
        </>
      )}
    </div>
  )
}

function WaitlistAction({ productId, userId, level }: { productId: string; userId: string; level?: WaitlistLevel }) {
  const queryClient = useQueryClient()
  const waitlist = useQuery(myWaitlistQuery(userId))
  const orders = useQuery(myOrdersQuery(userId))

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ['me', 'waitlist'] })
    queryClient.invalidateQueries({ queryKey: ['waitlist-level', productId] })
  }
  const join = useMutation({ mutationFn: () => joinWaitlist(productId), onSuccess: refresh })
  const leave = useMutation({ mutationFn: leaveWaitlist, onSuccess: refresh })

  if (waitlist.isPending || orders.isPending) return <p className="text-muted">Wird geladen …</p>

  const ownReservation = orders.data?.some(
    (o) => (o.status === 'requested' || o.status === 'confirmed') && o.items.some((i) => i.product?.id === productId),
  )
  const entry = waitlist.data?.find((e) => e.product?.id === productId)

  if (ownReservation) {
    return (
      <p>
        Du hast dieses Stück reserviert. Details findest du unter{' '}
        <Link to="/konto" className="underline">
          Mein Konto
        </Link>
        .
      </p>
    )
  }

  if (entry) {
    return (
      <>
        <p className="font-medium text-gift">✓ Du stehst auf der Warteliste.</p>
        <p>Wird das Stück wieder frei, bekommst du eine E-Mail. Wer dann zuerst anfragt, bekommt es.</p>
        <button onClick={() => leave.mutate(entry.id)} disabled={leave.isPending} className="text-muted underline hover:text-accent">
          Von der Warteliste austragen
        </button>
      </>
    )
  }

  return (
    <>
      {level && <p>{WAITLIST_LABELS[level]}</p>}
      <button onClick={() => join.mutate()} disabled={join.isPending} className={buttonClass()}>
        Benachrichtige mich, wenn es wieder frei wird
      </button>
      <FormError>{join.isError ? errorMessage(join.error) : null}</FormError>
    </>
  )
}

function Gallery({
  images,
  title,
  dimmed,
}: {
  images: { path: string; alt: string }[]
  title: string
  dimmed: boolean
}) {
  const [active, setActive] = useState(0)
  const current = images[active]

  return (
    <div>
      <div className={`aspect-[4/3] overflow-hidden rounded-xl border border-line ${dimmed ? 'opacity-60 grayscale' : ''}`}>
        <ProductImage image={current} title={title} />
      </div>
      {images.length > 1 && (
        <ul className="mt-3 flex gap-2 overflow-x-auto" aria-label="Weitere Fotos">
          {images.map((image, index) => (
            <li key={image.path}>
              <button
                onClick={() => setActive(index)}
                aria-label={`Foto ${index + 1} anzeigen`}
                aria-current={index === active}
                className={`size-20 overflow-hidden rounded-lg border-2 ${index === active ? 'border-accent' : 'border-transparent'}`}
              >
                <ProductImage image={image} title={title} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
