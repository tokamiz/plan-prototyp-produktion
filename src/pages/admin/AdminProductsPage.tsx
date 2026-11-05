import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Link } from 'react-router'
import { fieldClass } from '../../components/classes'
import { Notice } from '../../components/form'
import { ButtonLink, EmptyState, ErrorMessage, OfferBadge, Spinner, StatusBadge } from '../../components/ui'
import { fetchAdminProducts } from '../../features/admin/api'
import { useCreated } from '../../features/admin/createdNotice'
import { ProductImage } from '../../features/products/ProductImage'
import { offerPriceText } from '../../lib/format'

export function AdminProductsPage() {
  const products = useQuery({ queryKey: ['admin', 'products'], queryFn: fetchAdminProducts })
  const [search, setSearch] = useState('')
  // Nach „Stück anlegen“: Hinweis und das neue Stück hervorheben
  const created = useCreated()

  if (products.isPending) return <Spinner />
  if (products.isError) return <ErrorMessage error={products.error} retry={() => products.refetch()} />

  const term = search.trim().toLowerCase()
  const list = term ? products.data.filter((p) => p.title.toLowerCase().includes(term)) : products.data

  return (
    <div className="space-y-4">
      {created && (
        <Notice tone="success">
          „{created.title}“ wurde angelegt und ist jetzt auf der Website zu sehen.
        </Notice>
      )}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <input
          type="search"
          placeholder="Stück suchen …"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className={`${fieldClass} max-w-xs`}
          aria-label="Stück suchen"
        />
        <ButtonLink to="/admin/stuecke/neu">+ Neues Stück</ButtonLink>
      </div>

      {list.length === 0 ? (
        <EmptyState title={term ? 'Nichts gefunden' : 'Noch keine Stücke'} />
      ) : (
        <ul className="divide-y divide-line rounded-xl border border-line bg-card">
          {list.map((p) => {
            const waiting = p.waitlist[0]?.count ?? 0
            const images = [...p.images].sort((a, b) => a.sort_order - b.sort_order)
            return (
              <li key={p.id}>
                <Link
                  to={`/admin/stuecke/${p.id}`}
                  aria-current={p.id === created?.id ? 'true' : undefined}
                  className={`flex items-center gap-4 p-3 hover:bg-paper ${p.id === created?.id ? 'bg-gift-soft/60' : ''}`}
                >
                  <span className="size-14 shrink-0 overflow-hidden rounded-lg">
                    <ProductImage image={images[0]} title={p.title} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{p.title}</span>
                    <span className="text-sm text-muted">
                      {offerPriceText(p.offer_type, p.price_cents)}
                      {p.category && ` · ${p.category.name}`} · {images.length} Foto{images.length === 1 ? '' : 's'}
                    </span>
                  </span>
                  <span className="flex flex-wrap justify-end gap-2">
                    <OfferBadge offer={p.offer_type} />
                    <StatusBadge status={p.status} />
                    {waiting > 0 && (
                      <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-medium text-amber-900">
                        {waiting} warten
                      </span>
                    )}
                  </span>
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
