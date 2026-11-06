import { fieldClass } from '../../components/classes'
import { SelectField } from '../../components/SelectField'
import { OFFER_LABELS } from '../../lib/format'
import type { OfferType } from '../../lib/types'
import { DEFAULT_FILTERS, SORT_OPTIONS, hasActiveFilters, type ProductFilters, type SortKey } from './filters'

const filterLabelClass = 'mb-1.5 block text-xs font-medium text-muted'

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
        <span className={filterLabelClass}>Suche</span>
        <input
          type="search"
          value={filters.search}
          onChange={(e) => onChange({ ...filters, search: e.target.value })}
          placeholder="z. B. Tasse, Märchen …"
          maxLength={100}
          className={fieldClass}
        />
      </label>

      <SelectField
        label="Kategorie"
        labelClassName={filterLabelClass}
        value={filters.category ?? ''}
        onChange={(value) => onChange({ ...filters, category: value || null })}
        options={[
          { value: '', label: 'Alle Kategorien' },
          ...categories.map((c) => ({ value: c.slug, label: c.name })),
        ]}
      />

      <SelectField
        label="Angebotsart"
        labelClassName={filterLabelClass}
        value={filters.offer ?? ''}
        onChange={(value) => onChange({ ...filters, offer: (value || null) as OfferType | null })}
        options={[
          { value: '', label: 'Alle Angebote' },
          ...(Object.keys(OFFER_LABELS) as OfferType[]).map((offer) => ({ value: offer, label: OFFER_LABELS[offer] })),
        ]}
      />

      <SelectField
        label="Sortierung"
        labelClassName={filterLabelClass}
        value={filters.sort}
        onChange={(value) => onChange({ ...filters, sort: value as SortKey })}
        options={Object.entries(SORT_OPTIONS).map(([key, label]) => ({ value: key, label }))}
      />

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
