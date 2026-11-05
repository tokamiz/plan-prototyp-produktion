import { describe, expect, it } from 'vitest'
import * as t from './templates'

const SITE = 'https://flohmarkt.example'
const order: t.OrderData = {
  id: 'o1',
  pickup_until: '2026-11-15T10:00:00Z',
  message: 'Samstag <b>passt</b>',
  contact_phone: '0123',
  customer: { name: 'Erika', email: 'erika@example.com' },
  owner: { name: 'Familie', email: 'admin@example.com' },
  donation_recipient: { name: 'Ärzte ohne Grenzen', donation_url: 'https://msf.example/spenden', is_direct: false },
  items: [
    { title: 'Pfanne', offer_type: 'sale', amount_cents: 2000, slug: 'pfanne' },
    { title: 'Kanne', offer_type: 'donation', amount_cents: 1250, slug: 'kanne' },
    { title: 'Teller', offer_type: 'gift', amount_cents: 0, slug: 'teller' },
  ],
}

describe('E-Mail-Vorlagen', () => {
  it('Eingangsbestätigung nennt Stücke, Beträge und Abholfrist', () => {
    const mail = t.orderReceivedCustomer(order, SITE)
    expect(mail.subject).toBe('Deine Anfrage ist angekommen')
    expect(mail.text).toContain('Pfanne (20,00')
    expect(mail.text).toContain('Kanne (Spende 12,50')
    expect(mail.text).toContain('Teller (geschenkt)')
    expect(mail.text).toContain('15. November 2026')
    expect(mail.text).toContain(`${SITE}/konto`)
  })

  it('Bestätigung enthält den Link zur Spendenseite der Organisation', () => {
    expect(t.orderConfirmedCustomer(order, SITE).text).toContain('https://msf.example/spenden')
  })

  it('Bei „Direkt an uns“ gibt es keinen Spendenlink', () => {
    const direct = { ...order, donation_recipient: { name: 'Direkt an uns', donation_url: null, is_direct: true } }
    const mail = t.orderConfirmedCustomer(direct, SITE)
    expect(mail.text).not.toContain('Spendenseite')
    expect(mail.text).toContain('bei der Übergabe bezahlt')
  })

  it('Nachricht an den Besitzer enthält Kontaktdaten und maskiert HTML', () => {
    const mail = t.orderRequestedOwner(order, SITE)
    expect(mail.text).toContain('erika@example.com')
    expect(mail.text).toContain('Telefon: 0123')
    expect(mail.html).toContain('Samstag &lt;b&gt;passt&lt;/b&gt;')
    expect(mail.html).not.toContain('<b>passt</b>')
  })

  it('Kontaktnachricht maskiert HTML und verlinkt das Stück', () => {
    const mail = t.contactMessage(
      { name: 'Max', email: 'max@example.com', subject: 'Frage', message: '<script>x</script>', product_title: 'Pfanne', product_slug: 'pfanne' },
      SITE,
    )
    expect(mail.html).not.toContain('<script>')
    expect(mail.text).toContain(`${SITE}/stuecke/pfanne`)
  })

  it('Newsletter enthält den persönlichen Abmeldelink', () => {
    const mail = t.newsletterIssue({ subject: 'Neu', contentHtml: '<p>Hallo</p>', contentText: 'Hallo' }, `${SITE}/newsletter/abmelden?token=abc`)
    expect(mail.html).toContain('newsletter/abmelden?token=abc')
    expect(mail.text).toContain('Abmelden: https://flohmarkt.example/newsletter/abmelden?token=abc')
  })

  it('Bestätigungsmail für den Newsletter verlinkt die Bestätigungsseite', () => {
    expect(t.newsletterConfirm('tok', SITE).text).toContain(`${SITE}/newsletter/bestaetigen?token=tok`)
  })
})
