import { z } from 'zod'

/** Gleiche Grenzen wie in der Datenbank (contact_messages) und in contact-submit */
export const contactSchema = z.object({
  name: z.string().trim().min(1, 'Bitte gib deinen Namen ein.').max(100, 'Höchstens 100 Zeichen.'),
  email: z.string().trim().email('Bitte gib eine gültige E-Mail-Adresse ein.'),
  subject: z.string().trim().min(1, 'Bitte gib einen Betreff ein.').max(200, 'Höchstens 200 Zeichen.'),
  message: z.string().trim().min(1, 'Bitte schreib uns eine Nachricht.').max(5000, 'Höchstens 5000 Zeichen.'),
})

export type ContactValues = z.infer<typeof contactSchema>
