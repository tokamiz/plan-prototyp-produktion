# Datenmodell

[← Zur Übersicht](../DOCUMENTATION.md)

```mermaid
erDiagram
    profiles ||--o{ products : "besitzt (owner_id)"
    profiles ||--o{ orders : "bearbeitet als Besitzer (owner_id)"
    profiles ||--o{ posts : "schreibt"
    profiles ||--o{ orders : "sendet"
    profiles ||--o{ newsletters : "verschickt"
    categories ||--o{ products : "enthält"
    products ||--o{ product_images : "hat"
    products ||--o{ order_items : "angefragt in"
    orders ||--|{ order_items : "besteht aus"
    donation_recipients ||--o{ orders : "erhält Spenden aus"
    products |o--o{ contact_messages : "Frage zu"
    products ||--o{ waitlist_entries : "hat Warteliste"
    profiles ||--o{ waitlist_entries : "wartet auf"
    profiles |o--o{ contact_messages : "schreibt (wenn eingeloggt)"

    profiles {
        uuid id PK "= auth.users.id"
        text display_name
        text role "customer | admin"
        timestamptz created_at
    }
    categories {
        uuid id PK
        text slug UK
        text name
        int sort_order
    }
    products {
        uuid id PK
        uuid owner_id FK "Besitzer des Stücks"
        uuid category_id FK
        text title
        text slug UK
        text description
        text story "Geschichte, Herkunft"
        text condition "wie_neu | gut | gebraucht | mit_maengeln"
        text era "z. B. ca. 1950er"
        text offer_type "sale | donation | gift"
        int price_cents "sale: Pflicht, donation: Richtwert, gift: leer"
        int sort_price_cents "berechnet, nur zum Sortieren"
        text status "available | reserved | given"
        timestamptz created_at
        timestamptz updated_at
    }
    product_images {
        uuid id PK
        uuid product_id FK
        text path
        text alt
        int sort_order
    }
    donation_recipients {
        uuid id PK
        text name
        text description
        text donation_url "Spendenseite, leer bei direkt"
        text logo_path
        bool is_direct "true = Direkt an uns"
        bool active
        int sort_order
    }
    orders {
        uuid id PK
        uuid user_id FK "anfragende Person"
        uuid owner_id FK "Besitzer der Stücke"
        uuid donation_recipient_id FK "nur bei Spenden-Stücken"
        text status "requested | confirmed | cancelled | completed"
        text message
        text contact_phone
        timestamptz pickup_until "Abholfrist, Standard: Anfrage + 10 Tage"
        text cancel_reason "customer | owner | expired"
        timestamptz created_at
    }
    order_items {
        uuid id PK
        uuid order_id FK
        uuid product_id FK "leer, wenn das Stück gelöscht wurde"
        text product_title "Titel zum Zeitpunkt der Anfrage"
        text offer_type "zum Zeitpunkt der Anfrage"
        int amount_cents "sale: Preis, donation: Wunschbetrag, gift: 0"
    }
    posts {
        uuid id PK
        uuid author_id FK
        text title
        text slug UK
        text excerpt
        text content "Markdown"
        text cover_path
        bool published
        timestamptz published_at
    }
    subscribers {
        uuid id PK
        text email UK
        text status "pending | confirmed | unsubscribed"
        uuid confirm_token
        uuid unsubscribe_token
        timestamptz created_at
        timestamptz confirmed_at
        timestamptz unsubscribed_at
        timestamptz confirm_sent_at "keine Mail-Flut bei erneuter Anmeldung"
    }
    newsletters {
        uuid id PK
        text subject
        text content "Markdown"
        timestamptz sent_at
        int recipient_count
        uuid created_by FK
    }
    contact_messages {
        uuid id PK
        text name
        text email
        text subject
        text message
        uuid product_id FK "optional: Frage zu einem Stück"
        uuid user_id FK "optional: wenn eingeloggt"
        text status "new | answered | archived"
        timestamptz created_at
    }
    waitlist_entries {
        uuid id PK
        uuid product_id FK
        uuid user_id FK
        timestamptz created_at
    }
    email_outbox {
        uuid id PK
        text kind "waitlist_* | reservation_expired | order_*"
        text recipient
        jsonb payload
        timestamptz created_at
        timestamptz sent_at "leer = noch nicht verschickt"
        int attempts
        text last_error
        timestamptz claimed_at "Schutz gegen doppelten Versand"
    }
```

**Regeln in der Datenbank (`CHECK`-Constraints):**

- `sale` braucht einen Preis > 0; `gift` hat keinen Preis; bei `donation` ist der Preis optional (Richtwert).
- Eine Anfrage mit Spenden-Stücken braucht einen `donation_recipient_id`.
- Pro Person und Stück gibt es höchstens einen Wartelisten-Eintrag (`unique`).
- Alle Stücke einer Anfrage gehören demselben Besitzer (`orders.owner_id`). Liegen Stücke verschiedener Besitzer im Korb, legt `request_order` automatisch eine Anfrage pro Besitzer an. Im Abschlussprojekt gibt es nur einen Besitzer (die Admin), die Regel gilt aber schon.
- Es gibt genau einen aktiven Empfänger mit `is_direct = true`.

## Lebenszyklus eines Stücks

```mermaid
stateDiagram-v2
    [*] --> available : Admin legt Stück an
    available --> reserved : Anfrage gesendet
    reserved --> available : Anfrage storniert oder Abholfrist abgelaufen
    reserved --> given : Übergabe erfolgt
    given --> [*]

    note right of reserved
        Warteliste möglich.
        Beim Verlassen von „reserved“
        bekommen alle Wartenden eine E-Mail.
    end note
```

## Lebenszyklus einer Anfrage

```mermaid
stateDiagram-v2
    [*] --> requested : Kunde sendet Anfrage
    requested --> confirmed : Admin bestätigt
    requested --> cancelled : Admin oder Kunde storniert
    confirmed --> completed : Übergabe erfolgt
    confirmed --> cancelled : Übergabe kommt nicht zustande
    requested --> cancelled : Abholfrist abgelaufen (automatisch)
    confirmed --> cancelled : Abholfrist abgelaufen (automatisch)
    completed --> [*]
    cancelled --> [*]
```
