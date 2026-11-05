import { Link } from 'react-router'
import { OfferBadge, StatusBadge } from '../../components/ui'
import { offerPriceText } from '../../lib/format'
import type { OfferType, ProductStatus } from '../../lib/types'
import { ProductImage } from './ProductImage'

export interface ProductCardData {
  slug: string
  title: string
  offer_type: OfferType
  price_cents: number | null
  status: ProductStatus
  images: { path: string; alt: string }[]
  category: { name: string } | null
}

/** headingLevel: h2 direkt unter der Seitenüberschrift (Übersicht), h3 unter einer Abschnittsüberschrift (Startseite) */
export function ProductCard({ product, headingLevel = 'h3' }: { product: ProductCardData; headingLevel?: 'h2' | 'h3' }) {
  const Heading = headingLevel
  return (
    <article className="group overflow-hidden rounded-xl border border-line bg-card transition-shadow hover:shadow-md">
      <Link to={`/stuecke/${product.slug}`} className="block focus-visible:outline-offset-0">
        <div className={`aspect-[4/3] overflow-hidden ${product.status === 'given' ? 'opacity-60 grayscale' : ''}`}>
          <ProductImage
            image={product.images[0]}
            title={product.title}
            className="transition-transform duration-300 group-hover:scale-105"
          />
        </div>
        <div className="space-y-2 p-4">
          <div className="flex flex-wrap items-center gap-2">
            <OfferBadge offer={product.offer_type} />
            <StatusBadge status={product.status} />
          </div>
          <Heading className="text-lg leading-snug font-medium group-hover:text-accent">{product.title}</Heading>
          <p className="text-sm text-muted">
            {offerPriceText(product.offer_type, product.price_cents)}
            {product.category && <> · {product.category.name}</>}
          </p>
        </div>
      </Link>
    </article>
  )
}
