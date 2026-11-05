import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { buttonClass } from '../components/buttonClass'
import { ButtonLink, Container, ErrorMessage, OfferBadge, Spinner, StatusBadge } from '../components/ui'
import { site } from '../content/site'
import { cart, useCart } from '../features/cart/cart'
import { productQuery, waitlistLevelQuery } from '../features/products/api'
import { ProductImage } from '../features/products/ProductImage'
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
  const level = useQuery(waitlistLevelQuery(productId))
  return (
    <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm">
      <p className="font-medium">Dieses Stück ist gerade reserviert.</p>
      {level.data && <p className="mt-1">{WAITLIST_LABELS[level.data]}</p>}
      <p className="mt-2 text-muted">
        Melde dich an, um dich auf die Warteliste zu setzen. Wird das Stück wieder frei, bekommst du eine E-Mail.
      </p>
    </div>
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
