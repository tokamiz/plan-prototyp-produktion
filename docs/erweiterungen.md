# Mögliche Erweiterungen

Diese Punkte sind bewusst **nicht** Teil des Abschlussprojekts, aber im
Datenmodell und in der Architektur vorbereitet.

## Mehrere Anbieter / offene Plattform
- Neue Rolle `seller` in `profiles.role`; RLS-Regel „Anbieter verwaltet nur Stücke mit eigener `seller_id`“.
- Moderation: Feld `products.approved`, öffentliche Anzeige erst nach Freigabe durch Admin.
- Rechtliches vorher klären: Digital Services Act (Melde- und Abhilfeverfahren), DAC7-Meldepflichten, AGB für Anbieter.

## Online-Bezahlung mit Stripe
- Keine Grundgebühr, nur Gebühr pro Zahlung.
- Einfachster Weg: Stripe *Payment Link* pro Stück; besser: Edge Function erzeugt eine Checkout-Session, Webhook setzt das Stück auf `given`.

## Weitere Ideen
- Merkliste/Favoriten für eingeloggte Nutzer
- Volltextsuche (Postgres `tsvector`)
- Mehrsprachigkeit (Deutsch/Englisch)
