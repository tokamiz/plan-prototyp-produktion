# Erweiterungen und Zeitplan

[← Zur Übersicht](../DOCUMENTATION.md)

## Erweiterungen

Bewusst **nicht** Teil des Abschlussprojekts, aber vorbereitet.

### Ausbaustufen

| Stufe | Inhalt | Status |
|---|---|---|
| **1. Unser Flohmarkt** | Die Familie (Admin) bietet an; Verwandte, Freunde, Bekannte und gute Menschen stöbern und senden Anfragen | ✅ Abschlussprojekt |
| **2. Freunde bieten mit an** | Eingeladene Verwandte, Freunde und Bekannte stellen eigene Stücke ein. Jedes Stück hat einen Besitzer, Anfragen gehen direkt an ihn | Vorbereitet (E16, E26, E27) |
| 3. Offene Plattform | Jede registrierte Person kann Stücke einstellen | Nur bei Bedarf; rechtlich deutlich aufwendiger |

### Stufe 2: Freunde bieten mit an

**Idee:** Verwandte, Freunde und Bekannte können ihre alten Sachen ebenfalls
über den Flohmarkt weitergeben. Bei jedem Stück steht dann, wem es gehört.
Anfragen landen nicht mehr bei der Admin, sondern **direkt beim Besitzer**, und
der Besitzer meldet sich selbst bei der interessierten Person.

```mermaid
sequenceDiagram
    actor I as Interessierte Person
    participant A as React-App
    participant DB as Postgres
    participant M as Brevo
    actor B as Besitzer (z. B. Tante Anna)
    actor Ad as Admin

    Ad->>A: Lädt Besitzer ein (E-Mail)
    B->>A: Nimmt Einladung an, stellt Stücke ein
    I->>A: Legt Stücke von Anna und von uns in den Korb
    I->>A: „Anfrage senden“
    A->>DB: request_order
    Note over DB: Teilt automatisch auf:<br/>Anfrage 1 → Besitzer Anna<br/>Anfrage 2 → Besitzer Familie
    DB-->>A: Zwei Anfrage-IDs
    A->>M: Benachrichtigung an jeden Besitzer
    M-->>B: „Neue Anfrage für deine Stücke“
    B->>A: /mein-flohmarkt: Anfrage ansehen
    B->>I: Meldet sich per E-Mail oder Telefon
    B->>A: Bestätigen, abschließen oder stornieren
```

**Was sich für wen ändert**

| Wer | Was neu ist |
|---|---|
| Besucher | Auf jeder Detailseite steht „Angeboten von Anna“ (nur Vorname oder Anzeigename). In der Übersicht kann man nach Besitzer filtern. Die Bestätigung nennt, wer sich melden wird |
| Besitzer | Neuer Bereich `/mein-flohmarkt`: eigene Stücke anlegen und bearbeiten, Bilder hochladen, eigene Anfragen bearbeiten, eigene Nachrichten aus dem Kontaktformular sehen |
| Admin | Besitzer einladen und deaktivieren; sieht weiterhin alles und kann eingreifen; pflegt weiterhin die Spenden-Organisationen |
| Kontaktformular | „Frage zu diesem Stück“ geht direkt an den Besitzer des Stücks; allgemeine Fragen weiter an die Admin |

**Was technisch dazukommt**

| Bereich | Änderung |
|---|---|
| Rollen | Neue Rolle `owner` in `profiles.role` (neben `customer` und `admin`) |
| Einladung | Tabelle `owner_invitations`; Supabase Auth verschickt den Einladungslink |
| Rechte (RLS) | Besitzer verwalten nur Stücke mit eigener `owner_id`; sehen nur Anfragen mit eigener `owner_id` und die Kontaktdaten der jeweils anfragenden Person |
| Benachrichtigung | `request_order` löst pro Besitzer eine E-Mail aus (Datenbank-Trigger oder Edge Function) |
| Spenden | „Direkt an uns“ wird zu „Direkt an den Besitzer“; die Organisationen bleiben gemeinsam |
| Geschenk-Grenze | Gilt weiter pro anfragender Person über alle Besitzer hinweg (E14) |
| Bereits erledigt | `owner_id` an Stücken und Anfragen, Aufteilung pro Besitzer in `request_order` (E26) |

**Vorher zu klären**

- **Datenschutz:** Die Kontaktdaten der anfragenden Person gehen an den jeweiligen Besitzer. Das muss beim Absenden der Anfrage und in der Datenschutzerklärung stehen.
- **Verantwortung:** Jeder Besitzer verkauft bzw. verschenkt privat und ist selbst für Beschreibung und Übergabe verantwortlich. Das sollte in kurzen Regeln für Besitzer stehen, die man bei der Einladung bestätigt.
- **Kontingent:** Mehr Benachrichtigungen bedeuten mehr Mails. Das Brevo-Limit von 300 Mails pro Tag reicht für einen persönlichen Kreis aber weiterhin.

### Weitere Erweiterungen

| Erweiterung | Was dafür nötig ist |
|---|---|
| **Offene Plattform** | Zusätzlich Moderation (`products.approved`) und offene Registrierung als Besitzer. Rechtlich vorher klären: Digital Services Act, DAC7-Meldepflichten, AGB |
| **Online-Bezahlung (Stripe)** | Keine Grundgebühr. Einfach: Payment Link pro Stück. Besser: Edge Function erzeugt Checkout-Session, Webhook setzt Stück auf `given` |
| Merkliste | Tabelle `favorites` |
| Volltextsuche | Postgres `tsvector` |
| Mehrsprachigkeit | i18n-Bibliothek, Übersetzungstabellen |

## Zeitplan

Ursprünglich geplant waren zwei Wochen (04.–17.11.). Die technische Umsetzung war am 06.11. fertig; die restliche Zeit bleibt für Deployment, Design, Texte und Puffer.

```mermaid
gantt
    title Zwei Wochen bis zur Messe
    dateFormat YYYY-MM-DD
    axisFormat %d.%m.

    section Plan
    Recherche, Konzept, Doku          :done, 2026-11-04, 1d
    section Backend
    Migrationen, RLS, Seed, Warteliste :done, 2026-11-04, 2d
    Edge Functions Newsletter, Kontakt, Postausgang :done, 2026-11-05, 1d
    section Frontend öffentlich
    Layout, Landing Page, News        :done, 2026-11-05, 1d
    Stücke, Detail, Korb, Anfrage     :done, 2026-11-05, 1d
    Login, Konto, Newsletter, Kontakt :done, 2026-11-05, 1d
    section Admin
    Übersicht, Stücke, Blog, Upload   :done, 2026-11-05, 1d
    Anfragen, Spenden, Newsletter, Nachrichten :done, 2026-11-05, 1d
    section Produktion
    Tests, CI, Keep-Alive, README     :done, 2026-11-05, 2d
    Deployment                        :2026-11-07, 2d
    Design und Texte                  :2026-11-09, 3d
    Puffer, Reflexion                 :2026-11-12, 6d
```
