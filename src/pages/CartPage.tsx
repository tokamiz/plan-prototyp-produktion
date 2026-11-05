import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { buttonClass } from '../components/classes'
import { FormError, Notice, TextAreaField, TextField } from '../components/form'
import { ButtonLink, Container, EmptyState, ErrorMessage, OfferBadge, PageTitle, Spinner, StatusBadge } from '../components/ui'
import { site } from '../content/site'
import { useAuth, loginLink } from '../features/auth/useAuth'
import { cart, useCart, useCartPruned, type CartItem } from '../features/cart/cart'
import { requestDraft, useRequestDraft } from '../features/cart/draft'
import { GIFT_LIMIT, PICKUP_DAYS, checkRequest } from '../features/cart/request'
import { donationRecipientsQuery, requestOrder } from '../features/orders/api'
import { productsByIdsQuery, type CartProduct } from '../features/products/api'
import { ProductImage } from '../features/products/ProductImage'
import { errorDetails, errorKey, errorMessage } from '../lib/errors'
import { formatPrice, offerPriceText } from '../lib/format'
import { centsToInput, parseEuro } from '../lib/money'

/**
 * Korb und Anfrage. Ablauf: docs/07-ablaeufe.md („Anfrage senden“)
 */
export function CartPage() {
  const items = useCart()
  const pruned = useCartPruned()
  const ids = items.map((i) => i.productId)
  const products = useQuery({ ...productsByIdsQuery(ids), enabled: ids.length > 0 })

  // Stücke, die es nicht mehr gibt (gelöscht), automatisch aus dem Korb nehmen.
  // Der Korb liegt außerhalb von React (localStorage), daher ist ein Effekt hier richtig.
  const idsKey = ids.join(',')
  useEffect(() => {
    // Nur mit einer Antwort für genau diese IDs (bei geänderten IDs ist data bis zur neuen Antwort leer)
    if (products.isSuccess) cart.prune(idsKey.split(','), products.data.map((p) => p.id))
  }, [products.isSuccess, products.data, idsKey])
  // Hinweis beim Verlassen der Seite zurücksetzen
  useEffect(() => () => cart.dismissPruned(), [])

  return (
    <Container className="max-w-3xl">
      <title>{`Korb · ${site.name}`}</title>
      <PageTitle>Dein Korb</PageTitle>

      {pruned > 0 && (
        <div className="mb-6">
          <Notice tone="warning">
            {pruned === 1
              ? 'Ein Stück aus deinem Korb gibt es nicht mehr. Wir haben es entfernt.'
              : `${pruned} Stücke aus deinem Korb gibt es nicht mehr. Wir haben sie entfernt.`}
          </Notice>
        </div>
      )}

      {ids.length === 0 ? (
        <EmptyState title="Dein Korb ist leer">
          <ButtonLink to="/stuecke">Stücke ansehen</ButtonLink>
        </EmptyState>
      ) : products.isPending ? (
        <Spinner />
      ) : products.isError ? (
        <ErrorMessage error={products.error} retry={() => products.refetch()} />
      ) : (
        <Cart items={items} products={products.data} />
      )}
    </Container>
  )
}

function Cart({ items, products }: { items: CartItem[]; products: CartProduct[] }) {
  const { user } = useAuth()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const recipients = useQuery(donationRecipientsQuery())

  // Auswahl, Nachricht und Telefon überstehen Login und Seitenwechsel (im Browser gespeichert)
  const draft = useRequestDraft()
  const { message, phone } = draft
  // Nur gültig, wenn der gespeicherte Empfänger noch aktiv ist
  const recipientId = recipients.data?.some((r) => r.id === draft.recipientId) ? draft.recipientId : null
  const [showErrors, setShowErrors] = useState(false)

  // Reihenfolge wie im Korb; gelöschte Stücke fallen weg
  const ordered = items
    .map((item) => ({ item, product: products.find((p) => p.id === item.productId) }))
    .filter((row): row is { item: CartItem; product: CartProduct } => row.product !== undefined)

  const check = checkRequest(items, products)
  const saleTotal = ordered
    .filter(({ product }) => product.offer_type === 'sale' && product.status === 'available')
    .reduce((sum, { product }) => sum + (product.price_cents ?? 0), 0)

  const send = useMutation({
    mutationFn: requestOrder,
    onSuccess: (orderIds) => {
      cart.clear()
      requestDraft.clear()
      queryClient.invalidateQueries({ queryKey: ['products'] })
      queryClient.invalidateQueries({ queryKey: ['product'] })
      queryClient.invalidateQueries({ queryKey: ['me'] })
      navigate('/konto', {
        state: {
          notice:
            orderIds.length > 1
              ? `Danke! Deine Anfrage ist angekommen und wurde an ${orderIds.length} Besitzer verteilt. Die Stücke sind für dich reserviert.`
              : 'Danke! Deine Anfrage ist angekommen. Die Stücke sind für dich reserviert. Wir melden uns bei dir.',
        },
      })
    },
    onError: (error) => {
      // Jemand war schneller: Daten neu laden, damit die betroffenen Stücke markiert werden
      if (errorKey(error) === 'product_unavailable') {
        queryClient.invalidateQueries({ queryKey: ['products-by-ids'] })
      }
    },
  })

  const canSubmit =
    check.items.length > 0 &&
    check.unavailable.length === 0 &&
    check.missingAmounts.length === 0 &&
    (!check.hasDonations || recipientId !== null) &&
    check.giftCount <= GIFT_LIMIT

  function submit(event: React.FormEvent) {
    event.preventDefault()
    setShowErrors(true)
    if (!canSubmit || send.isPending) return
    send.mutate({ items: check.items, donationRecipientId: check.hasDonations ? recipientId : null, message, contactPhone: phone })
  }

  const unavailableAfterError = errorKey(send.error) === 'product_unavailable' ? errorDetails(send.error) : []

  return (
    <form onSubmit={submit} noValidate className="space-y-8">
      <ul className="divide-y divide-line rounded-xl border border-line bg-card">
        {ordered.map(({ item, product }) => (
          <CartRow
            key={product.id}
            item={item}
            product={product}
            missingAmount={showErrors && check.missingAmounts.includes(product.id)}
            justTaken={unavailableAfterError.includes(product.id)}
          />
        ))}
      </ul>

      {saleTotal > 0 && (
        <p className="text-right text-sm">
          Summe der Verkaufs-Stücke: <strong>{formatPrice(saleTotal)}</strong>
        </p>
      )}

      {check.unavailable.length > 0 && (
        <Notice tone="warning">
          Bitte entferne die Stücke, die nicht mehr verfügbar sind. Bei reservierten Stücken kannst du dich auf der
          Detailseite auf die Warteliste setzen.
        </Notice>
      )}

      {check.giftCount > GIFT_LIMIT && (
        <Notice tone="warning">
          Du kannst höchstens {GIFT_LIMIT} Geschenke gleichzeitig anfragen. Bitte entferne{' '}
          {check.giftCount - GIFT_LIMIT === 1 ? 'eines' : `${check.giftCount - GIFT_LIMIT}`}.
        </Notice>
      )}

      {check.hasDonations && (
        <fieldset className="rounded-xl border border-line bg-card p-5">
          <legend className="px-1 font-display text-xl font-semibold">Wem soll deine Spende zugutekommen?</legend>
          {recipients.isPending ? (
            <Spinner />
          ) : recipients.isError ? (
            <ErrorMessage error={recipients.error} retry={() => recipients.refetch()} />
          ) : (
            <div className="mt-3 space-y-3">
              {recipients.data.map((r) => (
                <label
                  key={r.id}
                  className={`flex cursor-pointer gap-3 rounded-lg border p-3 ${recipientId === r.id ? 'border-accent bg-sale-soft/40' : 'border-line'}`}
                >
                  <input
                    type="radio"
                    name="recipient"
                    value={r.id}
                    checked={recipientId === r.id}
                    onChange={() => requestDraft.update({ recipientId: r.id })}
                    className="mt-1 accent-accent"
                  />
                  <span>
                    <span className="font-medium">{r.name}</span>
                    {r.description && <span className="block text-sm text-muted">{r.description}</span>}
                    {r.donation_url && (
                      <span className="block text-sm text-muted">
                        Du spendest selbst über die{' '}
                        <a href={r.donation_url} target="_blank" rel="noreferrer" className="underline">
                          Spendenseite der Organisation
                        </a>
                        , sobald wir die Anfrage bestätigt haben.
                      </span>
                    )}
                  </span>
                </label>
              ))}
              {showErrors && recipientId === null && (
                <p className="text-sm text-red-700">Bitte wähle einen Empfänger aus.</p>
              )}
            </div>
          )}
        </fieldset>
      )}

      {user ? (
        <section className="space-y-4">
          <h2 className="text-xl font-semibold">Deine Nachricht</h2>
          <TextAreaField
            label="Nachricht (optional)"
            hint="Zum Beispiel, wann du gut abholen kannst."
            maxLength={2000}
            value={message}
            onChange={(e) => requestDraft.update({ message: e.target.value })}
          />
          <TextField
            label="Telefon (optional)"
            type="tel"
            autoComplete="tel"
            hint="Falls wir dich lieber anrufen sollen."
            maxLength={40}
            value={phone}
            onChange={(e) => requestDraft.update({ phone: e.target.value })}
          />
        </section>
      ) : null}

      <Notice>
        <p className="font-medium">Abholung innerhalb von {PICKUP_DAYS} Tagen</p>
        <p className="mt-1">
          Mit der Anfrage werden die Stücke für dich reserviert. Bitte hole sie innerhalb von {PICKUP_DAYS} Tagen ab. Wenn
          das nicht klappt, gib uns bitte rechtzeitig Bescheid. Sonst wird die Reservierung automatisch storniert.
        </p>
        <p className="mt-2 text-muted">{site.privateSaleNote}</p>
      </Notice>

      <FormError>{send.isError ? errorMessage(send.error) : null}</FormError>

      {user ? (
        <button type="submit" disabled={send.isPending} className={`${buttonClass()} w-full sm:w-auto`}>
          {send.isPending ? 'Wird gesendet …' : 'Anfrage senden'}
        </button>
      ) : (
        <div className="space-y-2">
          <Link to={loginLink('/korb')} className={buttonClass()}>
            Anmelden und Anfrage senden
          </Link>
          <p className="text-sm text-muted">Dein Korb bleibt erhalten.</p>
        </div>
      )}
    </form>
  )
}

function CartRow({
  item,
  product,
  missingAmount,
  justTaken,
}: {
  item: CartItem
  product: CartProduct
  missingAmount: boolean
  justTaken: boolean
}) {
  // Eingabe als Text halten, damit „12,“ beim Tippen nicht sofort verschwindet
  const [amountText, setAmountText] = useState(() => centsToInput(item.amountCents ?? product.price_cents))

  return (
    <li className="flex gap-4 p-4">
      <Link to={`/stuecke/${product.slug}`} className="size-20 shrink-0 overflow-hidden rounded-lg">
        <ProductImage image={product.images[0]} title={product.title} />
      </Link>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap gap-2">
          <OfferBadge offer={product.offer_type} />
          <StatusBadge status={product.status} />
        </div>
        <Link to={`/stuecke/${product.slug}`} className="mt-1 block font-medium hover:text-accent">
          {product.title}
        </Link>
        <p className="text-sm text-muted">{offerPriceText(product.offer_type, product.price_cents)}</p>

        {(product.status !== 'available' || justTaken) && (
          <p className="mt-1 text-sm text-amber-900">
            Dieses Stück ist leider nicht mehr verfügbar.{' '}
            {product.status === 'reserved' && (
              <Link to={`/stuecke/${product.slug}`} className="underline">
                Zur Warteliste
              </Link>
            )}
          </p>
        )}

        {product.offer_type === 'donation' && product.status === 'available' && (
          <label className="mt-3 flex items-center gap-2 text-sm">
            <span>Deine Spende:</span>
            <input
              inputMode="decimal"
              value={amountText}
              onChange={(e) => {
                setAmountText(e.target.value)
                // Leeres oder ungültiges Feld = 0 → wird als fehlender Betrag gemeldet
                cart.setAmount(product.id, parseEuro(e.target.value) ?? 0)
              }}
              aria-invalid={missingAmount || undefined}
              className="w-24 rounded-lg border border-line bg-card px-3 py-1 focus:border-accent focus:outline-none aria-[invalid=true]:border-red-500"
              placeholder="0"
            />
            <span>€</span>
          </label>
        )}
        {missingAmount && <p className="mt-1 text-sm text-red-700">Bitte gib einen Betrag über 0 € ein.</p>}
      </div>
      <button
        type="button"
        onClick={() => cart.remove(product.id)}
        className="self-start text-sm text-muted hover:text-accent"
        aria-label={`${product.title} aus dem Korb entfernen`}
      >
        Entfernen
      </button>
    </li>
  )
}
