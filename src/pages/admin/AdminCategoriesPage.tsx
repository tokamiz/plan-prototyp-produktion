import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { buttonClass, fieldClass } from '../../components/classes'
import { ConfirmButton } from '../../components/ConfirmButton'
import { FormError } from '../../components/form'
import { SelectField } from '../../components/SelectField'
import { ErrorMessage, Spinner } from '../../components/ui'
import { deleteCategory, fetchAdminCategories, saveCategory } from '../../features/admin/api'
import { errorMessage } from '../../lib/errors'

type Category = Awaited<ReturnType<typeof fetchAdminCategories>>[number]

const NEW = '__neu__'

/**
 * /admin/kategorien: Kategorie im Auswahlmenü wählen und bearbeiten –
 * oder über „+ Neue Kategorie anlegen“ eine neue erstellen (E71).
 */
export function AdminCategoriesPage() {
  const categories = useQuery({ queryKey: ['admin', 'categories'], queryFn: fetchAdminCategories })
  const [selected, setSelected] = useState<string>(NEW)

  if (categories.isPending) return <Spinner />
  if (categories.isError) return <ErrorMessage error={categories.error} retry={() => categories.refetch()} />

  const list = categories.data
  const current = list.find((c) => c.id === selected) ?? null
  const nextSort = Math.max(0, ...list.map((c) => c.sort_order)) + 10
  const count = (c: Category) => c.products[0]?.count ?? 0

  return (
    <div className="max-w-xl space-y-6">
      <p className="text-sm text-muted">
        Kategorien erscheinen im Filter der Übersicht und auf den Stücken. Wähle eine Kategorie zum Bearbeiten – oder
        lege eine neue an, wenn keine passt.
      </p>

      <label className="block">
        <span className="mb-1 block text-sm font-medium">Kategorie</span>
        <SelectField value={current ? current.id : NEW} onChange={(e) => setSelected(e.target.value)}>
          {list.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name} ({count(c)})
            </option>
          ))}
          <option value={NEW}>+ Neue Kategorie anlegen</option>
        </SelectField>
      </label>

      <CategoryForm
        // neuer Schlüssel = Formular mit den Werten der gewählten Kategorie neu aufbauen
        key={current?.id ?? NEW}
        category={current}
        used={current ? count(current) : 0}
        nextSort={nextSort}
        existingNames={list.map((c) => c.name.toLowerCase())}
        onSaved={(id) => setSelected(id)}
        onDeleted={() => setSelected(NEW)}
      />
    </div>
  )
}

function CategoryForm({
  category,
  used,
  nextSort,
  existingNames,
  onSaved,
  onDeleted,
}: {
  category: Category | null
  used: number
  nextSort: number
  existingNames: string[]
  onSaved: (id: string) => void
  onDeleted: () => void
}) {
  const queryClient = useQueryClient()
  const [name, setName] = useState(category?.name ?? '')
  const [sort, setSort] = useState(category?.sort_order ?? nextSort)
  const [saved, setSaved] = useState(false)

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ['admin'] })
    queryClient.invalidateQueries({ queryKey: ['categories'] })
    queryClient.invalidateQueries({ queryKey: ['products'] })
  }
  const save = useMutation({
    mutationFn: () => saveCategory({ name: name.trim(), sort_order: sort }, category?.id),
    onSuccess: async (id) => {
      await queryClient.invalidateQueries({ queryKey: ['admin', 'categories'] })
      refresh()
      setSaved(true)
      onSaved(id)
    },
  })
  const del = useMutation({
    mutationFn: () => deleteCategory(category!.id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['admin', 'categories'] })
      refresh()
      onDeleted()
    },
  })

  const trimmed = name.trim()
  const duplicate =
    trimmed !== '' && existingNames.includes(trimmed.toLowerCase()) && trimmed.toLowerCase() !== category?.name.toLowerCase()
  const changed = trimmed !== (category?.name ?? '') || sort !== (category?.sort_order ?? nextSort)

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        if (trimmed && !duplicate && changed) save.mutate()
      }}
      className="space-y-4 rounded-xl border border-line bg-card p-5"
    >
      <h2 className="text-lg font-semibold">{category ? `„${category.name}“ bearbeiten` : 'Neue Kategorie'}</h2>

      <label className="block">
        <span className="mb-1 block text-sm font-medium">Name</span>
        <input
          value={name}
          onChange={(e) => {
            setSaved(false)
            setName(e.target.value)
          }}
          maxLength={60}
          placeholder={category ? undefined : 'z. B. Gläser & Vasen'}
          aria-invalid={duplicate || undefined}
          className={`${fieldClass} aria-[invalid=true]:border-red-500`}
        />
        {duplicate && <span className="mt-1 block text-sm text-red-700">Diese Kategorie gibt es schon – wähle sie oben aus.</span>}
      </label>

      <label className="block">
        <span className="mb-1 block text-sm font-medium">Reihenfolge</span>
        <input
          type="number"
          value={sort}
          onChange={(e) => {
            setSaved(false)
            setSort(Number(e.target.value) || 0)
          }}
          className={`${fieldClass} max-w-28`}
        />
        <span className="mt-1 block text-sm text-muted">Kleinere Zahlen stehen weiter oben.</span>
      </label>

      {category && (
        <p className="text-sm text-muted">
          {used === 0 ? 'Noch keine Stücke in dieser Kategorie.' : `${used} ${used === 1 ? 'Stück' : 'Stücke'} in dieser Kategorie.`}
        </p>
      )}

      <FormError>{save.isError || del.isError ? errorMessage(save.error ?? del.error) : null}</FormError>

      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={save.isPending || !trimmed || duplicate || !changed} className={buttonClass()}>
          {category ? 'Speichern' : 'Anlegen'}
        </button>
        {saved && !changed && <span className="text-sm text-gift">✓ Gespeichert</span>}
        {category && (
          <span className="ml-auto">
            <ConfirmButton
              question={
                used > 0
                  ? `Löschen? ${used} ${used === 1 ? 'Stück ist' : 'Stücke sind'} danach ohne Kategorie.`
                  : `„${category.name}“ löschen?`
              }
              confirmLabel="Ja, löschen"
              danger
              onConfirm={() => del.mutate()}
              disabled={del.isPending}
              className="text-sm text-muted underline hover:text-red-700"
            >
              Kategorie löschen
            </ConfirmButton>
          </span>
        )}
      </div>
    </form>
  )
}
