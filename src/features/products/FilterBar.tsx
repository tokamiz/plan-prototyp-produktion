import { fieldClass } from '../../components/classes'
import { SelectField } from '../../components/SelectField'
import { OFFER_LABELS } from '../../lib/format'
import type { OfferType } from '../../lib/types'
import { DEFAULT_FILTERS, SORT_OPTIONS, hasActiveFilters, type ProductFilters, type SortKey } from './filters'


export function FilterBar({
  filters,
  categories,
  onChange,
}: {
  filters: ProductFilters
  categories: { slug: string; name: string }[]
  onChange: (next: ProductFilters) => void
}) {
  return (
    <form
      role="search"
      aria-label="Stücke filtern"
      onSubmit={(event) => event.preventDefault()}
      className="grid gap-3 rounded-xl border border-line bg-card/60 p-4 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1fr]"
    >
      <label className="block">
        <span className="mb-1.5 block text-xs font-medium text-muted">Suche</span>
        <input
          type="search"
          value={filters.search}
          onChange={(e) => onChange({ ...filters, search: e.target.value })}
          placeholder="z. B. Tasse, Märchen …"
          maxLength={100}
          className={fieldClass}
        />
      </label>

      <label className="block">
        <span className="mb-1.5 block text-xs font-medium text-muted">Kategorie</span>
        <SelectField
          value={filters.category ?? ''}
          onChange={(e) => onChange({ ...filters, category: e.target.value || null })}
        >
          <option value="">Alle Kategorien</option>
          {categories.map((c) => (
            <option key={c.slug} value={c.slug}>
              {c.name}
            </option>
          ))}
        </SelectField>
      </label>

      <label className="block">
        <span className="mb-1.5 block text-xs font-medium text-muted">Angebotsart</span>
        <SelectField
          value={filters.offer ?? ''}
          onChange={(e) => onChange({ ...filters, offer: (e.target.value || null) as OfferType | null })}
        >
          <option value="">Alle Angebote</option>
          {(Object.keys(OFFER_LABELS) as OfferType[]).map((offer) => (
            <option key={offer} value={offer}>
              {OFFER_LABELS[offer]}
            </option>
          ))}
        </SelectField>
      </label>

      <label className="block">
        <span className="mb-1.5 block text-xs font-medium text-muted">Sortierung</span>
        <SelectField
          value={filters.sort}
          onChange={(e) => onChange({ ...filters, sort: e.target.value as SortKey })}
        >
          {Object.entries(SORT_OPTIONS).map(([key, label]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </SelectField>
      </label>

      <div className="flex flex-wrap items-center justify-between gap-3 sm:col-span-2 lg:col-span-4">
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={filters.showGiven}
            onChange={(e) => onChange({ ...filters, showGiven: e.target.checked })}
            className="size-4 accent-accent"
          />
          Bereits vergebene Stücke anzeigen
        </label>
        {hasActiveFilters(filters) && (
          <button
            type="button"
            onClick={() => onChange({ ...DEFAULT_FILTERS, sort: filters.sort })}
            className="text-sm font-medium text-accent underline-offset-2 hover:underline"
          >
            Filter zurücksetzen
          </button>
        )}
      </div>
    </form>
  )
}
