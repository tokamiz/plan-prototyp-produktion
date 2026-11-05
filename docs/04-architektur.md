# Architektur und Sicherheit

[← Zur Übersicht](../DOCUMENTATION.md)

## Architektur

```mermaid
flowchart TB
    subgraph Browser["Browser"]
        App["React-App<br/>(Vite, TypeScript, Tailwind)"]
        Korb[("Warenkorb<br/>localStorage")]
        App --- Korb
    end

    subgraph CF["Cloudflare Pages"]
        Static["Statische Dateien<br/>HTML, JS, CSS"]
    end

    subgraph SB["Supabase"]
        Auth["Auth<br/>Login, Registrierung"]
        DB[("Postgres<br/>mit Row Level Security")]
        Storage[("Storage<br/>Bilder")]
        Cron["pg_cron<br/>Zeitgesteuerte Aufgaben"]
        subgraph EF["Edge Functions"]
            Sub["newsletter-subscribe"]
            Conf["newsletter-confirm"]
            Unsub["newsletter-unsubscribe"]
            Send["newsletter-send<br/>(nur Admin)"]
            Contact["contact-submit"]
            Outbox["outbox-send<br/>(Postausgang)"]
        end
    end

    Brevo["Brevo API<br/>E-Mail-Versand"]
    GH["GitHub Actions<br/>Tests, Keep-Alive"]

    Static -->|liefert aus| App
    App -->|supabase-js| Auth
    App -->|supabase-js| DB
    App -->|Upload, Anzeige| Storage
    App -->|fetch| EF
    EF -->|"schreiben in<br/>email_outbox"| DB
    Outbox --> Brevo
    Cron -->|"täglich: Fristen"| DB
    Cron -->|"alle 5 Min (pg_net)"| Outbox
    GH -->|Push auf main| CF
    GH -->|alle 3 Tage| DB
```

**Grundprinzip:** Der Browser spricht direkt mit Supabase. Der öffentliche
`anon`-Schlüssel darf im Browser stehen, weil Row Level Security auf dem Server
festlegt, wer was lesen und schreiben darf. Alles, was einen **geheimen**
Schlüssel braucht (Brevo), läuft in Edge Functions.

**Kein eigener Node.js-Server (E22):** Supabase übernimmt die Aufgaben eines
klassischen Backends. Server-Logik steckt in SQL (Row Level Security,
`request_order`) und in Edge Functions. Node.js läuft nur lokal und in der CI
als Werkzeug, nicht auf einem Server.

### Tech-Stack

| Bereich | Wahl |
|---|---|
| Frontend | React 19, Vite, TypeScript |
| Routing | React Router |
| Styling | Tailwind CSS |
| Daten laden | supabase-js + TanStack Query |
| Formulare | react-hook-form + Zod |
| Blog-Inhalt | Markdown (react-markdown) |
| Tests | Vitest + Testing Library |
| Lint | oxlint |
| CI | GitHub Actions (Lint, Tests, Build bei jedem Push) |

## Rechte und Sicherheit

| Tabelle | Gäste | Kunden | Admin |
|---|---|---|---|
| products, product_images, categories | lesen | lesen | alles |
| donation_recipients | aktive lesen | aktive lesen | alles |
| posts | veröffentlichte lesen | wie Gäste | alles |
| profiles | – | eigenes lesen/ändern (ohne `role`) | alle lesen |
| orders, order_items | – | eigene lesen; anlegen nur über `request_order`; eigene offene Anfrage stornieren | alles; Status ändern, Abholfrist verlängern |
| subscribers, newsletters | – | – | lesen; schreiben nur über Edge Functions |
| contact_messages | anlegen nur über Edge Function `contact-submit` | wie Gäste | lesen, Status ändern, löschen |
| waitlist_entries | – | eigene lesen und löschen; eintragen nur über `join_waitlist` | alles lesen und löschen |
| email_outbox | – | – | lesen; schreiben nur Trigger und Edge Function |
| Storage `images` | lesen (öffentliche Adresse) | lesen (öffentliche Adresse) | über die API auflisten, hochladen, löschen |

- **Protected Route** im Frontend: `/admin` ist nur mit Rolle `admin` sichtbar. Das ist Bedienkomfort, keine Sicherheit.
- **Row Level Security** auf dem Server: Das ist die eigentliche Sicherheit. Auch wer die API direkt aufruft, kommt nicht an fremde Daten.
- **Die Rolle `admin`** kann nur in der Datenbank vergeben werden, nicht über die App.
- **Geheime Schlüssel** (Brevo, Service-Role-Key) liegen nur in den Edge-Function-Secrets, nie im Repository oder im Browser.

## Datenbank-Funktionen

Logik, die zuverlässig oder geschützt sein muss, liegt als Funktion in der Datenbank
(`supabase/migrations`). Das Frontend ruft sie mit `supabase.rpc('…')` auf.

| Funktion | Wer darf sie aufrufen | Aufgabe |
|---|---|---|
| `request_order` | angemeldete Personen | Korb als Anfrage absenden: prüft Verfügbarkeit, Geschenk-Grenze, Spende; reserviert; eine Anfrage pro Besitzer |
| `join_waitlist` | angemeldete Personen | Auf die Warteliste eines reservierten Stücks setzen (mit allen Regeln) |
| `waitlist_level` | alle | Grobe Angabe zur Warteliste: none / some / many |
| `my_newsletter_status`, `set_my_newsletter` | angemeldete Personen | Newsletter im Konto ansehen, an- und abbestellen (nur eigene Adresse) |
| `admin_user_emails` | nur Admin | E-Mail-Adressen zu Anfragen |
| `is_admin` | alle (liefert nur true/false) | Prüfung in den Zugriffsregeln |
| `claim_outbox`, `order_mail_data`, `contact_recipient` | nur Edge Functions (Service-Role) | Mailversand: Mails übernehmen, Inhalte laden, Empfänger bestimmen |
| `expire_reservations`, `trigger_outbox_send` | nur pg_cron | Nachts abgelaufene Reservierungen stornieren; alle 5 Minuten den Mailversand anstoßen |
| `gift_limit`, `pickup_days`, `waitlist_many_threshold` | intern | Einstellungen an einer Stelle (3 Geschenke, 10 Tage, „mehr als 3“) |

**Trigger** (laufen automatisch bei Änderungen): Profil beim Registrieren anlegen ·
Newsletter nach bestätigter Registrierung mit Häkchen · Statuswechsel einer Anfrage prüfen
und Stücke mitziehen · Mails bei neuer Anfrage, Bestätigung, Stornierung · Warteliste
benachrichtigen, wenn ein Stück frei oder vergeben ist · `updated_at` setzen.
