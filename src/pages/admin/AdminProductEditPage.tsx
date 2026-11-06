import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { Link, useNavigate, useParams } from 'react-router'
import { buttonClass, fieldClass } from '../../components/classes'
import { ConfirmButton } from '../../components/ConfirmButton'
import { FormError, Notice, TextAreaField, TextField } from '../../components/form'
import { SelectField } from '../../components/SelectField'
import { ErrorMessage, Spinner } from '../../components/ui'
import {
  addProductImage,
  saveCategory,
  deleteProduct,
  deleteProductImage,
  fetchAdminProduct,
  saveProduct,
  updateProductImage,
} from '../../features/admin/api'
import { createdState } from '../../features/admin/createdNotice'
import { uploadImage } from '../../features/admin/images'
import { productSchema, toProductInsert, type ProductFormValues } from '../../features/admin/schemas'
import { categoriesQuery } from '../../features/products/api'
import { ProductImage } from '../../features/products/ProductImage'
import { errorMessage } from '../../lib/errors'
import { CONDITION_LABELS, OFFER_LABELS } from '../../lib/format'
import { centsToInput } from '../../lib/money'

const NEW_CATEGORY = '__neu__'

/** /admin/stuecke/neu und /admin/stuecke/:id */
export function AdminProductEditPage() {
  const { id } = useParams()
  const isNew = !id || id === 'neu'
  const product = useQuery({
    queryKey: ['admin', 'product', id],
    queryFn: () => fetchAdminProduct(id!),
    enabled: !isNew,
  })

  if (!isNew && product.isPending) return <Spinner />
  if (!isNew && product.isError) return <ErrorMessage error={product.error} retry={() => product.refetch()} />

  const p = isNew ? null : product.data!
  return (
    <div className="max-w-3xl space-y-10">
      <Link to="/admin/stuecke" className="text-sm text-muted hover:text-accent">
        ← Alle Stücke
      </Link>
      <ProductForm key={p?.id ?? 'neu'} product={p} />
      {p && <Photos productId={p.id} title={p.title} images={[...p.images].sort((a, b) => a.sort_order - b.sort_order)} />}
      {p && <DangerZone product={p} />}
    </div>
  )
}

type Product = Awaited<ReturnType<typeof fetchAdminProduct>>

function ProductForm({ product }: { product: Product | null }) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const categories = useQuery(categoriesQuery())
  const [saved, setSaved] = useState(false)

  const form = useForm<ProductFormValues>({
    resolver: zodResolver(productSchema),
    defaultValues: {
      title: product?.title ?? '',
      category_id: product?.category_id ?? '',
      offer_type: product?.offer_type ?? 'sale',
      price: centsToInput(product?.price_cents),
      condition: product?.condition ?? 'gut',
      era: product?.era ?? '',
      description: product?.description ?? '',
      story: product?.story ?? '',
      status: product?.status ?? 'available',
    },
  })
  const offer = useWatch({ control: form.control, name: 'offer_type' })
  // Kategorie als gesteuertes Feld: so zeigt die Auswahl eine eben angelegte Kategorie zuverlässig an
  form.register('category_id')
  const categoryId = useWatch({ control: form.control, name: 'category_id' })
  // Zustand und Status ebenso gesteuert (eigenes Auswahlmenü statt <select>)
  form.register('condition')
  form.register('status')
  const condition = useWatch({ control: form.control, name: 'condition' })
  const status = useWatch({ control: form.control, name: 'status' })
  // null = Eingabefeld zu; Text = neue Kategorie wird gerade eingegeben
  const [newCategory, setNewCategory] = useState<string | null>(null)
  const createCategory = useMutation({
    mutationFn: async (name: string) => {
      const existing = categories.data?.find((c) => c.name.toLowerCase() === name.toLowerCase())
      if (existing) return existing.id // gibt es schon → einfach auswählen
      const nextSort = Math.max(0, ...(categories.data ?? []).map((c) => c.sort_order)) + 10
      return saveCategory({ name, sort_order: nextSort })
    },
    onSuccess: async (id) => {
      await queryClient.invalidateQueries({ queryKey: ['categories'] })
      queryClient.invalidateQueries({ queryKey: ['admin', 'categories'] })
      form.setValue('category_id', id, { shouldDirty: true })
      setNewCategory(null)
    },
  })
  const errors = form.formState.errors

  // Nur beim neuen Stück: Fotos schon im Formular auswählen, hochgeladen wird nach dem Anlegen
  const [newPhotos, setNewPhotos] = useState<File[]>([])

  const save = useMutation({
    mutationFn: async (values: ProductFormValues) => {
      const result = await saveProduct(toProductInsert(values), product?.id)
      if (!product) {
        let order = 0
        for (const file of newPhotos) {
          const path = await uploadImage(file, `products/${result.id}`)
          await addProductImage(result.id, path, order++)
        }
      }
      return result
    },
    onSuccess: ({ id }) => {
      queryClient.invalidateQueries({ queryKey: ['admin'] })
      queryClient.invalidateQueries({ queryKey: ['products'] })
      queryClient.invalidateQueries({ queryKey: ['product'] })
      if (product) {
        setSaved(true) // Bearbeiten: auf der Seite bleiben
      } else {
        // Neues Stück: zurück zur Übersicht, dort Hinweis und Hervorhebung (E72)
        navigate('/admin/stuecke', createdState(id, form.getValues('title')))
      }
    },
  })

  return (
    <form
      onSubmit={form.handleSubmit((values) => {
        setSaved(false)
        save.mutate(values)
      })}
      noValidate
      className="space-y-5"
    >
      <h2 className="text-2xl font-semibold">{product ? 'Stück bearbeiten' : 'Neues Stück'}</h2>
      <TextField label="Titel" {...form.register('title')} error={errors.title} />

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <SelectField
            label="Kategorie"
            value={newCategory !== null ? NEW_CATEGORY : categoryId}
            onChange={(value) => {
              // Letzter Eintrag „+ Neue Kategorie …“ öffnet das Eingabefeld darunter
              if (value === NEW_CATEGORY) setNewCategory('')
              else {
                setNewCategory(null)
                form.setValue('category_id', value, { shouldDirty: true })
              }
            }}
            options={[
              { value: '', label: '– ohne –' },
              ...(categories.data ?? []).map((c) => ({ value: c.id, label: c.name })),
              { value: NEW_CATEGORY, label: '+ Neue Kategorie …' },
            ]}
          />
          {newCategory !== null && (
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <input
                autoFocus
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    if (newCategory.trim()) createCategory.mutate(newCategory.trim())
                  }
                  if (e.key === 'Escape') setNewCategory(null)
                }}
                maxLength={60}
                placeholder="Name der neuen Kategorie"
                aria-label="Name der neuen Kategorie"
                className={`${fieldClass} h-9 max-w-56`}
              />
              <button
                type="button"
                disabled={!newCategory.trim() || createCategory.isPending}
                onClick={() => createCategory.mutate(newCategory.trim())}
                className={`${buttonClass('secondary')} py-1.5`}
              >
                Anlegen
              </button>
              <button type="button" onClick={() => setNewCategory(null)} className="text-sm text-muted underline">
                Abbrechen
              </button>
              <FormError>{createCategory.isError ? errorMessage(createCategory.error) : null}</FormError>
            </div>
          )}
        </div>
        <SelectField
          label="Zustand"
          value={condition}
          onChange={(value) => form.setValue('condition', value as ProductFormValues['condition'], { shouldDirty: true })}
          options={Object.entries(CONDITION_LABELS).map(([value, label]) => ({ value, label }))}
        />
      </div>

      <fieldset>
        <legend className="mb-2 text-sm font-medium">Angebotsart</legend>
        <div className="flex flex-wrap gap-3">
          {(Object.keys(OFFER_LABELS) as (keyof typeof OFFER_LABELS)[]).map((o) => (
            <label key={o} className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-sm ${offer === o ? 'border-accent bg-sale-soft/40' : 'border-line bg-card'}`}>
              <input type="radio" value={o} {...form.register('offer_type')} className="accent-accent" />
              {OFFER_LABELS[o]}
            </label>
          ))}
        </div>
      </fieldset>

      {offer !== 'gift' && (
        <TextField
          label={offer === 'sale' ? 'Preis in €' : 'Richtwert in € (optional)'}
          inputMode="decimal"
          placeholder={offer === 'sale' ? 'z. B. 25' : 'leer = ohne Richtwert'}
          {...form.register('price')}
          error={errors.price}
          className={`${fieldClass} max-w-40`}
        />
      )}

      <TextField label="Alter (optional)" placeholder="z. B. ca. 1950er" {...form.register('era')} error={errors.era} />
      <TextAreaField label="Beschreibung" rows={5} {...form.register('description')} error={errors.description} />
      <TextAreaField
        label="Die Geschichte dazu (optional)"
        rows={3}
        hint="Woher stammt das Stück, was verbindet ihr damit?"
        {...form.register('story')}
        error={errors.story}
      />

      {product?.status === 'reserved' ? (
        <Notice>Das Stück ist reserviert. Den Status steuerst du über die Anfrage (bestätigen, abholen, stornieren).</Notice>
      ) : (
        <SelectField
          label="Status"
          className="max-w-xs"
          value={status}
          onChange={(value) => form.setValue('status', value as ProductFormValues['status'], { shouldDirty: true })}
          options={[
            { value: 'available', label: 'Verfügbar' },
            { value: 'given', label: 'Vergeben (z. B. außerhalb der Website)' },
          ]}
        />
      )}

      {!product && (
        <div className="space-y-2">
          <span className="block text-sm font-medium">Fotos (optional)</span>
          {newPhotos.length > 0 && (
            <ul className="flex flex-wrap gap-2">
              {newPhotos.map((file, index) => (
                <li key={`${file.name}-${index}`} className="flex items-center gap-2 rounded-full border border-line bg-card px-3 py-1 text-sm">
                  {file.name}
                  <button
                    type="button"
                    onClick={() => setNewPhotos((files) => files.filter((_, i) => i !== index))}
                    aria-label={`${file.name} entfernen`}
                    className="text-muted hover:text-red-700"
                  >
                    ✕
                  </button>
                </li>
              ))}
            </ul>
          )}
          <label className={buttonClass('secondary')}>
            + Fotos auswählen
            <input
              type="file"
              accept="image/*"
              multiple
              className="sr-only"
              onChange={(e) => {
                const files = [...(e.target.files ?? [])]
                e.target.value = ''
                setNewPhotos((current) => [...current, ...files])
              }}
            />
          </label>
          <p className="text-sm text-muted">Das erste Foto erscheint in der Übersicht. Reihenfolge und Beschreibungen kannst du später ändern.</p>
        </div>
      )}

      <FormError>{save.isError ? errorMessage(save.error) : null}</FormError>
      {saved && !form.formState.isDirty && <Notice tone="success">Gespeichert.</Notice>}
      <div className="flex flex-wrap items-center gap-4">
        <button type="submit" disabled={save.isPending} className={buttonClass()}>
          {save.isPending ? (newPhotos.length ? 'Fotos werden hochgeladen …' : 'Wird gespeichert …') : product ? 'Änderungen speichern' : 'Stück anlegen'}
        </button>
        {product && (
          <Link to={`/stuecke/${product.slug}`} className="text-sm text-accent hover:underline">
            Auf der Website ansehen →
          </Link>
        )}
      </div>
    </form>
  )
}

function Photos({
  productId,
  title,
  images,
}: {
  productId: string
  title: string
  images: { id: string; path: string; alt: string; sort_order: number }[]
}) {
  const queryClient = useQueryClient()
  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ['admin'] })
    queryClient.invalidateQueries({ queryKey: ['products'] })
    queryClient.invalidateQueries({ queryKey: ['product'] })
  }

  const upload = useMutation({
    mutationFn: async (files: File[]) => {
      let order = images.length ? Math.max(...images.map((i) => i.sort_order)) + 1 : 0
      for (const file of files) {
        const path = await uploadImage(file, `products/${productId}`)
        await addProductImage(productId, path, order++)
      }
    },
    onSettled: refresh,
  })
  const remove = useMutation({
    mutationFn: (image: { id: string; path: string }) => deleteProductImage(image.id, image.path),
    onSettled: refresh,
  })
  const move = useMutation({
    mutationFn: async ({ index, direction }: { index: number; direction: -1 | 1 }) => {
      const a = images[index]
      const b = images[index + direction]
      await updateProductImage(a.id, { sort_order: b.sort_order })
      await updateProductImage(b.id, { sort_order: a.sort_order })
    },
    onSettled: refresh,
  })
  const alt = useMutation({
    mutationFn: ({ id, value }: { id: string; value: string }) => updateProductImage(id, { alt: value }),
    onSettled: refresh,
  })

  const photoError = upload.error ?? remove.error ?? move.error ?? alt.error

  return (
    <section className="space-y-4">
      <h2 className="text-2xl font-semibold">Fotos</h2>
      <p className="text-sm text-muted">
        Das erste Foto erscheint in der Übersicht. Fotos werden vor dem Hochladen automatisch verkleinert.
      </p>

      {images.length > 0 && (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {images.map((image, index) => (
            <li key={image.id} className="overflow-hidden rounded-xl border border-line bg-card">
              <div className="aspect-[4/3]">
                <ProductImage image={image} title={title} />
              </div>
              <div className="space-y-2 p-3">
                <input
                  defaultValue={image.alt}
                  placeholder="Kurze Beschreibung (für Screenreader)"
                  aria-label={`Beschreibung von Foto ${index + 1}`}
                  onBlur={(e) => e.target.value !== image.alt && alt.mutate({ id: image.id, value: e.target.value.slice(0, 200) })}
                  className={`${fieldClass} h-9`}
                />
                <div className="flex items-center justify-between text-sm">
                  <span className="flex gap-1">
                    <button type="button" disabled={index === 0 || move.isPending} onClick={() => move.mutate({ index, direction: -1 })} className="rounded px-2 py-1 hover:bg-paper disabled:opacity-30" aria-label="Nach vorne">
                      ←
                    </button>
                    <button type="button" disabled={index === images.length - 1 || move.isPending} onClick={() => move.mutate({ index, direction: 1 })} className="rounded px-2 py-1 hover:bg-paper disabled:opacity-30" aria-label="Nach hinten">
                      →
                    </button>
                  </span>
                  <ConfirmButton
                    question="Foto löschen?"
                    confirmLabel="Ja"
                    danger
                    onConfirm={() => remove.mutate(image)}
                    disabled={remove.isPending}
                    className="text-muted hover:text-red-700"
                  >
                    Löschen
                  </ConfirmButton>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      <label className={`${buttonClass('secondary')} ${upload.isPending ? 'pointer-events-none opacity-50' : ''}`}>
        {upload.isPending ? 'Wird hochgeladen …' : '+ Fotos hinzufügen'}
        <input
          type="file"
          accept="image/*"
          multiple
          className="sr-only"
          onChange={(e) => {
            const files = [...(e.target.files ?? [])]
            e.target.value = ''
            if (files.length) upload.mutate(files)
          }}
        />
      </label>
      <FormError>{photoError ? errorMessage(photoError) : null}</FormError>
    </section>
  )
}

function DangerZone({ product }: { product: Product }) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const del = useMutation({
    mutationFn: () => deleteProduct(product.id, product.images.map((i) => i.path)),
    onSuccess: () => {
      queryClient.removeQueries({ queryKey: ['admin', 'product', product.id] })
      queryClient.invalidateQueries({ queryKey: ['admin'] })
      queryClient.invalidateQueries({ queryKey: ['products'] })
      queryClient.invalidateQueries({ queryKey: ['product'] })
      navigate('/admin/stuecke', { replace: true })
    },
  })

  return (
    <section className="rounded-xl border border-red-200 p-5">
      <h2 className="text-lg font-semibold">Stück löschen</h2>
      <p className="mt-1 text-sm text-muted">
        Löscht das Stück und seine Fotos. Bisherige Anfragen bleiben mit dem Titel erhalten.
        {product.status === 'reserved' && ' Achtung: Das Stück ist gerade reserviert.'}
      </p>
      <div className="mt-3">
        <ConfirmButton
          question={`„${product.title}“ wirklich löschen?`}
          confirmLabel="Ja, löschen"
          danger
          onConfirm={() => del.mutate()}
          disabled={del.isPending}
          className="rounded-full border border-red-300 px-4 py-2 text-sm font-medium text-red-800 hover:bg-red-50"
        >
          Endgültig löschen
        </ConfirmButton>
      </div>
      <FormError>{del.isError ? errorMessage(del.error) : null}</FormError>
    </section>
  )
}
