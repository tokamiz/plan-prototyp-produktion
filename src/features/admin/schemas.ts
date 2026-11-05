import { z } from 'zod'
import { parseEuro } from '../../lib/money'
import type { PostInsert, ProductInsert } from './api'

/** Formular „Stück“. Preisregeln wie in der Datenbank (Constraint price_matches_offer_type). */
export const productSchema = z
  .object({
    title: z.string().trim().min(1, 'Bitte gib einen Titel ein.').max(120, 'Höchstens 120 Zeichen.'),
    category_id: z.string(),
    offer_type: z.enum(['sale', 'donation', 'gift']),
    price: z.string(),
    condition: z.enum(['wie_neu', 'gut', 'gebraucht', 'mit_maengeln']),
    era: z.string().trim().max(60, 'Höchstens 60 Zeichen.'),
    description: z.string().trim().max(5000, 'Höchstens 5000 Zeichen.'),
    story: z.string().trim().max(5000, 'Höchstens 5000 Zeichen.'),
    status: z.enum(['available', 'reserved', 'given']),
  })
  .superRefine((values, ctx) => {
    const price = values.price.trim()
    if (values.offer_type === 'sale' && !(parseEuro(price) ?? 0)) {
      ctx.addIssue({ code: 'custom', path: ['price'], message: 'Bitte gib einen Preis über 0 € ein.' })
    }
    if (values.offer_type === 'donation' && price && !(parseEuro(price) ?? 0)) {
      ctx.addIssue({ code: 'custom', path: ['price'], message: 'Bitte gib einen gültigen Richtwert ein oder lass das Feld leer.' })
    }
  })

export type ProductFormValues = z.infer<typeof productSchema>

export function toProductInsert(values: ProductFormValues): ProductInsert {
  const price = parseEuro(values.price.trim())
  return {
    title: values.title.trim(),
    category_id: values.category_id || null,
    offer_type: values.offer_type,
    price_cents: values.offer_type === 'gift' ? null : price || null,
    condition: values.condition,
    era: values.era.trim() || null,
    description: values.description.trim(),
    story: values.story.trim() || null,
    status: values.status,
  }
}

/** Formular „Beitrag“ */
export const postSchema = z.object({
  title: z.string().trim().min(1, 'Bitte gib einen Titel ein.').max(160, 'Höchstens 160 Zeichen.'),
  excerpt: z.string().trim().max(500, 'Höchstens 500 Zeichen.'),
  content: z.string().trim().min(1, 'Bitte schreib einen Text.'),
  published: z.boolean(),
})

export type PostFormValues = z.infer<typeof postSchema>

export function toPostInsert(values: PostFormValues, extra: { cover_path: string | null; published_at: string | null }): PostInsert {
  return {
    title: values.title.trim(),
    excerpt: values.excerpt.trim(),
    content: values.content.trim(),
    published: values.published,
    cover_path: extra.cover_path,
    published_at: extra.published_at,
  }
}

/** Formular „Newsletter“ */
export const newsletterSchema = z.object({
  subject: z.string().trim().min(1, 'Bitte gib einen Betreff ein.').max(200, 'Höchstens 200 Zeichen.'),
  content: z.string().trim().min(1, 'Bitte schreib einen Text.').max(50_000),
})

export type NewsletterFormValues = z.infer<typeof newsletterSchema>
