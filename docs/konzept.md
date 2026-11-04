# Konzept: Ein freundlicher Flohmarkt

> *Verkaufen, verschenken, weitergeben.*

## Die Idee

Wir haben das Elternhaus geräumt. Viele Dinge sind zu schade zum Wegwerfen:
Geschirr, Bücher und teils historische Stücke. Sie sollen Menschen finden, die
sie gebrauchen können oder schätzen, und zwar in erster Linie im Freundes- und
Bekanntenkreis.

Daraus ergeben sich drei Besonderheiten:

1. **Jedes Stück ist ein Unikat** mit einer Geschichte. Es gibt keinen Lagerbestand: Ein Stück ist entweder *verfügbar*, *reserviert* oder *vergeben*. Zu jedem Stück gehören Zustand, ungefähres Alter und, wenn bekannt, seine Geschichte.
2. **Es gibt drei Angebotsarten**, nicht nur Verkauf (siehe unten).
3. **Es gibt kein Bezahlen auf der Seite.** Statt „Jetzt bezahlen“ sendet man eine **Anfrage**. Übergabe, Abholung und gegebenenfalls Bezahlung werden persönlich vereinbart, so wie man es unter Bekannten macht.

Im Blog stehen Geschichten aus dem Haus und Neuigkeiten, etwa „Neue Bücherkiste
eingetroffen“. Der Newsletter informiert über neue Stücke.

## Angebotsarten

| Art | Anzeige auf der Seite | Preis | Button |
|---|---|---|---|
| **Verkauf** | „25 €“ | Fester Preis | „Kaufen anfragen“ |
| **Gegen Spende** | „Gegen Spende (Richtwert 10 €)“ | Frei wählbar; Richtwert optional | „Mit Spende anfragen“ |
| **Geschenk** | „Zu verschenken“ | Kostenlos | „Haben möchten“ |

- Alle drei Arten landen im selben Korb und werden mit **einer** Anfrage abgeschickt.
- Bei Spenden-Stücken trägt die anfragende Person im Korb ihren Wunschbetrag ein. Er ist ein Angebot und keine Zahlungspflicht.
- Wofür die Spenden verwendet werden (z. B. für einen guten Zweck), kann die Admin im Spenden-Hinweis des Stücks und auf der Seite „Über uns“ beschreiben.
- Die Übersicht lässt sich nach Angebotsart filtern, z. B. „Nur Geschenke anzeigen“.
- **Fairness bei Geschenken:** Pro Person sind höchstens drei offene Geschenk-Anfragen gleichzeitig möglich, damit nicht eine Person alles abräumt. Der Wert ist im Code als Einstellung hinterlegt.

## Ausbaustufen

| Stufe | Inhalt | Im Abschlussprojekt? |
|---|---|---|
| **1. Freundes-Flohmarkt** | Die Familie (Admin) bietet an, Freunde und Bekannte stöbern, registrieren sich und senden Anfragen | ✅ Ja |
| 2. Mehrere Anbieter | Weitere Personen bekommen die Rolle „Anbieter“ und verwalten eigene Stücke | ❌ Vorbereitet im Datenmodell (`seller_id`) |
| 3. Offene Plattform | Jede registrierte Person kann Stücke einstellen, mit Moderation | ❌ Siehe `docs/erweiterungen.md` |

Jedes Stück hat schon in Stufe 1 einen `seller_id`. Dadurch ist der Schritt
zur Plattform eine Erweiterung, kein Umbau.

## Architektur

```
Browser (React-App)
   │  liest/schreibt direkt, abgesichert durch Row Level Security
   ▼
Supabase ──────────────────────────────────────────────
   ├─ Auth            Registrierung, Login, Passwort-Reset
   ├─ Postgres        Stücke, Blog, Abonnenten, Anfragen
   ├─ Storage         Bilder (öffentlich lesbar, nur Admin schreibt)
   └─ Edge Functions  alles mit geheimen Schlüsseln
         ├─ newsletter-subscribe   Anmeldung + Bestätigungsmail
         ├─ newsletter-confirm     Double-Opt-in bestätigen
         ├─ newsletter-unsubscribe Abmelden per Link
         └─ newsletter-send        Versand (nur Admin)
                │
                ▼
             Brevo API (E-Mail-Versand)

Hosting: Cloudflare Pages (baut automatisch bei jedem Push auf main)
Wartung: GitHub Actions (Tests, Keep-Alive gegen Supabase-Pause)
```

## Tech-Stack

| Bereich | Wahl | Begründung |
|---|---|---|
| Frontend | React + Vite + TypeScript | Verbreitet, gut dokumentiert, TypeScript fängt Fehler früh ab |
| Routing | React Router | Protected Routes für `/admin` |
| Styling | Tailwind CSS | Schnell, keine eigene CSS-Architektur nötig |
| Daten laden | supabase-js + TanStack Query | Caching, Lade- und Fehlerzustände ohne Eigenbau |
| Formulare | react-hook-form + Zod | Gültige Eingaben, gleiche Regeln überall |
| Blog-Inhalt | Markdown (react-markdown) | Einfach für die Admin, sicher (kein rohes HTML) |
| Tests | Vitest + Testing Library | Läuft in der CI bei jedem Push |
| Backend | Supabase (siehe `recherche.md`) | |

## Datenmodell

```
profiles        id (= auth.users.id), display_name, role ('customer' | 'admin'), created_at
categories      id, slug, name, sort_order
products        id, seller_id → profiles, category_id → categories,
                title, slug, description, story (Geschichte/Herkunft),
                condition ('wie_neu' | 'gut' | 'gebraucht' | 'mit_maengeln'),
                era (z. B. „ca. 1950er“),
                offer_type ('sale' | 'donation' | 'gift'),
                price_cents      -- sale: Pflicht; donation: Richtwert, optional; gift: leer
                donation_note    -- optional, z. B. wofür die Spende verwendet wird
                status ('available' | 'reserved' | 'given'),
                created_at, updated_at
product_images  id, product_id → products, path, alt, sort_order
posts           id, author_id → profiles, title, slug, excerpt, content (Markdown),
                cover_path, published, published_at, created_at
subscribers     id, email (unique), status ('pending' | 'confirmed' | 'unsubscribed'),
                confirm_token, unsubscribe_token, created_at, confirmed_at
newsletters     id, subject, content, sent_at, recipient_count, created_by → profiles
orders          id, user_id → profiles, status ('requested' | 'confirmed' |
                'cancelled' | 'completed'), message, contact_phone, created_at
order_items     order_id → orders, product_id → products,
                offer_type       -- Angebotsart zum Zeitpunkt der Anfrage
                amount_cents     -- sale: Preis; donation: Wunschbetrag; gift: 0
```

Eine Datenbank-Regel (`CHECK`) stellt sicher, dass Preis und Angebotsart
zusammenpassen: Ein Verkaufs-Stück braucht einen Preis, ein Geschenk hat keinen.

**Warenkorb:** Er liegt im Browser (localStorage), damit auch Gäste stöbern und
sammeln können. Für die Anfrage ist ein Login nötig.

**Anfrage:** Eine Postgres-Funktion (`request_order`) prüft in *einer*
Transaktion, dass alle Stücke noch verfügbar sind und die Geschenk-Grenze
eingehalten ist. Dann setzt sie die Stücke auf `reserved` und legt die Anfrage
an. So kann ein Unikat nicht zweimal vergeben werden.

## Rechte (Row Level Security)

| Tabelle | Gäste | Kunden | Admin |
|---|---|---|---|
| products, product_images, categories | lesen | lesen | alles |
| posts | nur veröffentlichte lesen | wie Gäste | alles |
| profiles | – | eigenes lesen/ändern (ohne `role`) | alle lesen |
| orders, order_items | – | eigene lesen, über `request_order` anlegen | alles |
| subscribers, newsletters | – | – | lesen (Schreiben nur über Edge Functions) |
| Storage `images` | lesen | lesen | hochladen/löschen |

Die Protected Route im Frontend versteckt `/admin` nur. Die eigentliche
Sicherheit liegt in diesen Regeln auf dem Server.

## Seiten

**Öffentlich**
- `/` Landing Page: Hero, „So funktioniert's“ (Kaufen, Spenden, Verschenken), Über uns (die Geschichte des Hauses), neueste Stücke, News-Feed, Newsletter-Formular
- `/stuecke` Übersicht mit Filter nach Kategorie, Angebotsart und Status
- `/stuecke/:slug` Detailseite mit Bildergalerie, Zustand, Geschichte, Angebotsart, „In den Korb“
- `/korb` Korb mit Wunschbetrag für Spenden-Stücke und „Anfrage senden“
- `/news`, `/news/:slug` Blog
- `/login`, `/registrieren`, `/konto` (eigene Anfragen)
- `/newsletter/bestaetigt`, `/newsletter/abgemeldet`
- `/impressum`, `/datenschutz`

**Admin (`/admin`, nur Rolle `admin`)**
- Übersicht: Zahl der Abonnenten, offene Anfragen, verfügbare/vergebene Stücke je Angebotsart
- Stücke: anlegen, bearbeiten, löschen, Bilder hochladen, Angebotsart und Status ändern
- Blog: Artikel anlegen, löschen, Titelbild hochladen
- Anfragen: bestätigen, abschließen (→ `given`), stornieren (→ wieder `available`)
- Newsletter: verfassen, Vorschau, an alle bestätigten Abonnenten senden

## Rechtliche Hinweise (keine Rechtsberatung)

- **Privatverkauf:** Als Privatperson kann man die Gewährleistung ausschließen. Der Hinweis „Privatverkauf, keine Garantie und Rücknahme“ steht auf jeder Detailseite und im Korb. Für Geschenke gilt dasselbe sinngemäß.
- **Spenden:** Spenden gehen an die Familie, nicht an einen gemeinnützigen Verein. Deshalb gibt es keine Spendenquittung, und das steht so auf der Seite. Sollen die Spenden weitergegeben werden, ist der Zweck im Spenden-Hinweis zu nennen.
- **Newsletter:** Double-Opt-in, Abmelde-Link in jeder Mail, Protokoll der Einwilligung (Zeitpunkt der Bestätigung).
- **Pflichtseiten:** Impressum und Datenschutzerklärung (Supabase, Brevo und Cloudflare als Auftragsverarbeiter nennen; Supabase-Region EU wählen).
- **Ausbaustufe Plattform:** Mit fremden Anbietern kommen weitere Pflichten dazu (u. a. Digital Services Act, Meldepflichten nach DAC7). Deshalb ist sie nicht Teil des Abschlussprojekts.
