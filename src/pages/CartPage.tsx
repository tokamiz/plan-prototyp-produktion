import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router'
import { ButtonLink, Container, EmptyState, ErrorMessage, OfferBadge, PageTitle, Spinner, StatusBadge } from '../components/ui'
import { site } from '../content/site'
import { cart, useCart } from '../features/cart/cart'
import { productsByIdsQuery, type CartProduct } from '../features/products/api'
import { ProductImage } from '../features/products/ProductImage'
import { formatPrice, offerPriceText } from '../lib/format'

/**
 * Korb: zeigt die Stücke mit aktuellen Daten aus der Datenbank.
 * Das Absenden der Anfrage (Login, Spenden-Empfänger, Abholfrist) folgt im nächsten Schritt.
 */
export function CartPage() {
  const items = useCart()
  const ids = items.map((i) => i.productId)
  const products = useQuery({ ...productsByIdsQuery(ids), enabled: ids.length > 0 })

  return (
    <Container className="max-w-3xl">
      <title>{`Korb · ${site.name}`}</title>
      <PageTitle>Dein Korb</PageTitle>

      {ids.length === 0 ? (
        <EmptyState title="Dein Korb ist leer">
          <ButtonLink to="/stuecke">Stücke ansehen</ButtonLink>
        </EmptyState>
      ) : products.isPending ? (
        <Spinner />
      ) : products.isError ? (
        <ErrorMessage error={products.error} retry={() => products.refetch()} />
      ) : (
        <CartList products={products.data} ids={ids} />
      )}
    </Container>
  )
}

function CartList({
  products,
  ids,
}: {
  products: CartProduct[]
  ids: string[]
}) {
  // Reihenfolge wie im Korb; gelöschte Stücke fallen weg
  const ordered = ids.map((id) => products.find((p) => p.id === id)).filter((p) => p !== undefined)
  const missing = ids.filter((id) => !products.some((p) => p.id === id))
  const saleTotal = ordered
    .filter((p) => p.offer_type === 'sale' && p.status === 'available')
    .reduce((sum, p) => sum + (p.price_cents ?? 0), 0)

  return (
    <>
      {missing.length > 0 && (
        <p role="status" className="mb-4 rounded-lg bg-amber-50 p-3 text-sm">
          {missing.length === 1 ? 'Ein Stück gibt es' : `${missing.length} Stücke gibt es`} nicht mehr.{' '}
          <button className="font-medium underline" onClick={() => missing.forEach((id) => cart.remove(id))}>
            Entfernen
          </button>
        </p>
      )}

      <ul className="divide-y divide-line rounded-xl border border-line bg-card">
        {ordered.map((p) => (
          <li key={p.id} className="flex gap-4 p-4">
            <Link to={`/stuecke/${p.slug}`} className="size-20 shrink-0 overflow-hidden rounded-lg">
              <ProductImage image={p.images[0]} title={p.title} />
            </Link>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap gap-2">
                <OfferBadge offer={p.offer_type} />
                <StatusBadge status={p.status} />
              </div>
              <Link to={`/stuecke/${p.slug}`} className="mt-1 block font-medium hover:text-accent">
                {p.title}
              </Link>
              <p className="text-sm text-muted">{offerPriceText(p.offer_type, p.price_cents)}</p>
              {p.status !== 'available' && (
                <p className="mt-1 text-sm text-amber-900">Dieses Stück ist leider nicht mehr verfügbar.</p>
              )}
            </div>
            <button
              onClick={() => cart.remove(p.id)}
              className="self-start text-sm text-muted hover:text-accent"
              aria-label={`${p.title} aus dem Korb entfernen`}
            >
              Entfernen
            </button>
          </li>
        ))}
      </ul>

      {saleTotal > 0 && (
        <p className="mt-4 text-right text-sm">
          Summe der Verkaufs-Stücke: <strong>{formatPrice(saleTotal)}</strong>
        </p>
      )}
    </>
  )
}
