import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useCallback, useMemo } from 'react'
import { useSearchParams } from 'react-router'
import { Container, EmptyState, ErrorMessage, PageTitle, Spinner } from '../components/ui'
import { categoriesQuery, productsQuery } from '../features/products/api'
import { FilterBar } from '../features/products/FilterBar'
import {
  DEFAULT_FILTERS,
  filtersToParams,
  hasActiveFilters,
  parseFilters,
  type ProductFilters,
} from '../features/products/filters'
import { ProductCard } from '../features/products/ProductCard'
import { useDebouncedValue } from '../lib/useDebouncedValue'

export function ProductsPage() {
  const [params, setParams] = useSearchParams()
  const filters = useMemo(() => parseFilters(params), [params])

  // replace: Tippen im Suchfeld soll nicht jeden Zwischenstand in den Verlauf schreiben
  const updateFilters = useCallback(
    (next: ProductFilters) => setParams(filtersToParams(next), { replace: true }),
    [setParams],
  )

  const categories = useQuery(categoriesQuery())
  // Das Suchfeld zeigt sofort jeden Buchstaben; die Datenbank wird erst nach einer kurzen Tipp-Pause gefragt
  const search = useDebouncedValue(filters.search, 300)
  const queryFilters = useMemo(() => ({ ...filters, search }), [filters, search])
  const products = useQuery({ ...productsQuery(queryFilters), placeholderData: keepPreviousData })

  return (
    <Container>
      <title>Stücke · Ein freundlicher Flohmarkt</title>
      <PageTitle lead="Kaufen, gegen Spende mitnehmen oder geschenkt bekommen.">Stücke</PageTitle>

      <FilterBar filters={filters} categories={categories.data ?? []} onChange={updateFilters} />

      <section aria-live="polite" className="mt-8">
        {products.isPending ? (
          <Spinner />
        ) : products.isError ? (
          <ErrorMessage error={products.error} retry={() => products.refetch()} />
        ) : products.data.length === 0 ? (
          <EmptyState title="Keine passenden Stücke gefunden">
            {!hasActiveFilters(filters) ? (
              'Bald gibt es hier mehr zu entdecken.'
            ) : (
              <button onClick={() => updateFilters(DEFAULT_FILTERS)} className="font-medium text-accent underline">
                Alle Stücke anzeigen
              </button>
            )}
          </EmptyState>
        ) : (
          <>
            <p className="mb-4 text-sm text-muted">
              {products.data.length === 1 ? '1 Stück' : `${products.data.length} Stücke`}
            </p>
            <div
              className={`grid gap-6 sm:grid-cols-2 lg:grid-cols-3 ${products.isPlaceholderData ? 'opacity-60' : ''}`}
            >
              {products.data.map((product) => (
                <ProductCard key={product.id} product={product} headingLevel="h2" />
              ))}
            </div>
          </>
        )}
      </section>
    </Container>
  )
}
