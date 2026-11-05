import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { buttonClass, fieldClass } from '../../components/classes'
import { FormError } from '../../components/form'
import { ErrorMessage, Spinner } from '../../components/ui'
import { fetchAdminRecipients, saveRecipient, type RecipientRow } from '../../features/admin/api'
import { errorMessage } from '../../lib/errors'

export function AdminDonationsPage() {
  const recipients = useQuery({ queryKey: ['admin', 'recipients'], queryFn: fetchAdminRecipients })
  if (recipients.isPending) return <Spinner />
  if (recipients.isError) return <ErrorMessage error={recipients.error} retry={() => recipients.refetch()} />

  const nextSort = Math.max(0, ...recipients.data.map((r) => r.sort_order)) + 10
  return (
    <div className="max-w-3xl space-y-4">
      <p className="text-sm text-muted">
        Diese Empfänger stehen bei Spenden-Stücken zur Auswahl. Deaktivierte erscheinen nicht mehr, bisherige Anfragen
        bleiben unverändert. Bitte die Links zu den Spendenseiten gelegentlich prüfen.
      </p>
      {recipients.data.map((r) => (
        <RecipientForm key={r.id} recipient={r} />
      ))}
      <RecipientForm key={`neu-${recipients.data.length}`} recipient={null} nextSort={nextSort} />
    </div>
  )
}

function RecipientForm({ recipient, nextSort = 100 }: { recipient: RecipientRow | null; nextSort?: number }) {
  const queryClient = useQueryClient()
  const [values, setValues] = useState({
    name: recipient?.name ?? '',
    description: recipient?.description ?? '',
    donation_url: recipient?.donation_url ?? '',
    active: recipient?.active ?? true,
    sort_order: recipient?.sort_order ?? nextSort,
  })
  const [saved, setSaved] = useState(false)
  const direct = recipient?.is_direct ?? false
  const urlInvalid = !direct && !/^https?:\/\/\S+\.\S+/.test(values.donation_url)

  const save = useMutation({
    mutationFn: () =>
      saveRecipient(
        {
          name: values.name.trim(),
          description: values.description.trim(),
          donation_url: direct ? null : values.donation_url.trim(),
          active: values.active,
          sort_order: values.sort_order,
        },
        recipient?.id,
      ),
    onSuccess: () => {
      setSaved(true)
      queryClient.invalidateQueries({ queryKey: ['admin'] })
      queryClient.invalidateQueries({ queryKey: ['donation-recipients'] })
    },
  })
  const set = (patch: Partial<typeof values>) => {
    setSaved(false)
    setValues((v) => ({ ...v, ...patch }))
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        if (values.name.trim() && !urlInvalid) save.mutate()
      }}
      className={`space-y-3 rounded-xl border p-5 ${recipient ? 'border-line bg-card' : 'border-dashed border-line'} ${!values.active ? 'opacity-70' : ''}`}
    >
      <p className="text-sm font-medium text-muted">
        {recipient ? (direct ? 'Direkt an den Besitzer (Bezahlung bei Übergabe)' : 'Organisation') : 'Neue Organisation'}
      </p>
      <label className="block">
        <span className="mb-1 block text-sm font-medium">Name</span>
        <input value={values.name} onChange={(e) => set({ name: e.target.value })} maxLength={120} required className={fieldClass} />
      </label>
      <label className="block">
        <span className="mb-1 block text-sm font-medium">Kurzbeschreibung</span>
        <input value={values.description} onChange={(e) => set({ description: e.target.value })} maxLength={1000} className={fieldClass} />
      </label>
      {!direct && (
        <label className="block">
          <span className="mb-1 block text-sm font-medium">Link zur Spendenseite</span>
          <input
            type="url"
            value={values.donation_url}
            onChange={(e) => set({ donation_url: e.target.value })}
            placeholder="https://…"
            aria-invalid={(values.donation_url !== '' && urlInvalid) || undefined}
            className={`${fieldClass} aria-[invalid=true]:border-red-500`}
          />
        </label>
      )}
      <div className="flex flex-wrap items-center gap-4">
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={values.active} onChange={(e) => set({ active: e.target.checked })} className="size-4 accent-accent" />
          Aktiv
        </label>
        <label className="flex items-center gap-2 text-sm">
          Reihenfolge
          <input
            type="number"
            value={values.sort_order}
            onChange={(e) => set({ sort_order: Number(e.target.value) || 0 })}
            className={`${fieldClass} h-9 w-20`}
          />
        </label>
        <button type="submit" disabled={save.isPending || !values.name.trim() || urlInvalid} className={buttonClass(recipient ? 'secondary' : 'primary')}>
          {recipient ? 'Speichern' : 'Hinzufügen'}
        </button>
        {saved && <span className="text-sm text-gift">✓ Gespeichert</span>}
      </div>
      <FormError>{save.isError ? errorMessage(save.error) : null}</FormError>
    </form>
  )
}
