import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { Link, useNavigate, useParams } from 'react-router'
import { buttonClass, fieldClass } from '../../components/classes'
import { FormError, Notice, TextAreaField, TextField } from '../../components/form'
import { SelectField } from '../../components/SelectField'
import { ErrorMessage, Spinner } from '../../components/ui'
import {
  addProductImage,
  deleteProduct,
  deleteProductImage,
  fetchAdminProduct,
  saveProduct,
  updateProductImage,
} from '../../features/admin/api'
import { uploadImage } from '../../features/admin/images'
import { productSchema, toProductInsert, type ProductFormValues } from '../../features/admin/schemas'
import { categoriesQuery } from '../../features/products/api'
import { ProductImage } from '../../features/products/ProductImage'
import { errorMessage } from '../../lib/errors'
import { CONDITION_LABELS, OFFER_LABELS } from '../../lib/format'
import { centsToInput } from '../../lib/money'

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
      {p ? (
        <Photos productId={p.id} title={p.title} images={[...p.images].sort((a, b) => a.sort_order - b.sort_order)} />
      ) : (
        <p className="text-sm text-muted">Fotos kannst du hinzufügen, sobald das Stück gespeichert ist.</p>
      )}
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
  const errors = form.formState.errors

  const save = useMutation({
    mutationFn: (values: ProductFormValues) => saveProduct(toProductInsert(values), product?.id),
    onSuccess: ({ id }) => {
      queryClient.invalidateQueries({ queryKey: ['admin'] })
      queryClient.invalidateQueries({ queryKey: ['products'] })
      queryClient.invalidateQueries({ queryKey: ['product'] })
      setSaved(true)
      if (!product) navigate(`/admin/stuecke/${id}`, { replace: true })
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
        <label className="block">
          <span className="mb-1 block text-sm font-medium">Kategorie</span>
          <SelectField {...form.register('category_id')}>
            <option value="">– ohne –</option>
            {categories.data?.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </SelectField>
        </label>
        <label className="block">
          <span className="mb-1 block text-sm font-medium">Zustand</span>
          <SelectField {...form.register('condition')}>
            {Object.entries(CONDITION_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </SelectField>
        </label>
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
        <label className="block max-w-xs">
          <span className="mb-1 block text-sm font-medium">Status</span>
          <SelectField {...form.register('status')}>
            <option value="available">Verfügbar</option>
            <option value="given">Vergeben (z. B. außerhalb der Website)</option>
          </SelectField>
        </label>
      )}

      <FormError>{save.isError ? errorMessage(save.error) : null}</FormError>
      {saved && !form.formState.isDirty && <Notice tone="success">Gespeichert.</Notice>}
      <div className="flex flex-wrap items-center gap-4">
        <button type="submit" disabled={save.isPending} className={buttonClass()}>
          {save.isPending ? 'Wird gespeichert …' : product ? 'Änderungen speichern' : 'Stück anlegen'}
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
                  <button
                    type="button"
                    disabled={remove.isPending}
                    onClick={() => window.confirm('Dieses Foto löschen?') && remove.mutate(image)}
                    className="text-muted hover:text-red-700"
                  >
                    Löschen
                  </button>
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
      <button
        type="button"
        disabled={del.isPending}
        onClick={() => window.confirm(`„${product.title}“ wirklich löschen?`) && del.mutate()}
        className="mt-3 rounded-full border border-red-300 px-4 py-2 text-sm font-medium text-red-800 hover:bg-red-50"
      >
        Endgültig löschen
      </button>
      <FormError>{del.isError ? errorMessage(del.error) : null}</FormError>
    </section>
  )
}
