# Ein freundlicher Flohmarkt

> *Verkaufen, verschenken, weitergeben.*

Wir haben viele alte Sachen, die wir gerne an Verwandte, Freunde, Bekannte und
einfach gute Menschen weitergeben möchten. Diese Website ist der Flohmarkt dafür:
Jedes Stück kann **gekauft**, **gegen eine Spende** mitgenommen oder **geschenkt**
werden. Bezahlt und übergeben wird persönlich.

Abschlussprojekt „Plan, Prototyp, Produktion“ der App Akademie
([Aufgabenstellung](docs/00-aufgabe.md)).

## Was die Website kann

| Für Besucher | Für die Verwaltung (`/admin`) |
|---|---|
| Stücke mit Suche, Filter und Sortierung | Übersicht mit Zahlen und Warnungen |
| Korb und Anfrage (Reservierung, Abholung in 10 Tagen) | Anfragen bestätigen, abschließen, Frist verlängern |
| Spende an ausgewählte Organisationen oder direkt | Stücke mit Fotos, Kategorien, Spenden-Empfänger |
| Warteliste für reservierte Stücke | Blog mit Titelbild |
| Konto, Newsletter (Double-Opt-in), Kontaktformular | Newsletter verfassen und versenden, Nachrichten |

## Technik

React + Vite + TypeScript · Tailwind CSS · Supabase (Postgres, Auth, Storage,
Edge Functions) · Brevo (E-Mail) · Cloudflare Pages (Hosting) · GitHub Actions (CI, Keep-Alive)

**Laufende Kosten: nur die Domain** (ca. 5–15 € pro Jahr), keine Kreditkarte nötig.
Warum genau diese Dienste: [Recherche](docs/03-recherche.md) und [Entscheidungsprotokoll](docs/02-entscheidungen.md).

## Schnellstart (lokal)

Voraussetzungen: [Node.js](https://nodejs.org) 24+ und [Docker Desktop](https://www.docker.com/products/docker-desktop/) (läuft).

```bash
npm install
cp .env.example .env.local                                   # Werte siehe unten
cp supabase/functions/.env.example supabase/functions/.env
npm run db:start                                             # Supabase in Docker (beim ersten Mal einige Minuten)
npx supabase status                                          # API URL und anon key → in .env.local eintragen
npx supabase functions serve                                 # E-Mail-Funktionen (eigenes Terminal)
npm run dev                                                  # http://localhost:5173
```

| Lokal | Adresse / Zugang |
|---|---|
| Website | http://localhost:5173 |
| Verwaltung | `admin@flohmarkt.local` / `flohmarkt-admin` |
| Kunde | `kunde@flohmarkt.local` / `flohmarkt-kunde` |
| Datenbank ansehen (Supabase Studio) | http://127.0.0.1:54323 |
| Alle E-Mails (Mailpit – lokal geht nichts echt raus) | http://127.0.0.1:54324 |

## Prüfen

```bash
npm run lint        # Code-Prüfung
npm test            # Frontend- und E-Mail-Vorlagen-Tests (Vitest)
npm run db:test     # Datenbank-Tests (pgTAP): Zugriffsregeln, Anfragen, Warteliste, Mailversand
npm run build       # Produktions-Build
```

Dasselbe läuft bei jedem Push automatisch auf GitHub (`.github/workflows/ci.yml`),
zusätzlich die Typprüfung der Edge Functions.

## Dokumentation

Alles Weitere steht in **[DOCUMENTATION.md](DOCUMENTATION.md)** und im Ordner [`docs/`](docs/):
Idee, Entscheidungen, Architektur, Datenmodell, Abläufe, Seiten, Deployment, Rechtliches.

- **Online stellen:** [Checkliste in docs/09](docs/09-entwicklung-und-deployment.md#checkliste-für-die-veröffentlichung)
- **Texte ändern:** `src/content/site.ts` (Startseite, Über uns, Impressum, Datenschutz)
- **E-Mail-Texte:** `supabase/functions/_shared/templates.ts` und `supabase/templates/`

## Projektaufbau

```
src/
  content/site.ts        alle festen Texte der Website
  pages/                 Seiten (öffentlich und admin/)
  features/              Bausteine je Thema (products, cart, auth, admin, …)
  components/, lib/      gemeinsame Oberflächen-Teile und Hilfsfunktionen
supabase/
  migrations/            Datenbank-Struktur, Zugriffsregeln, Funktionen (werden 1:1 online übernommen)
  functions/             Edge Functions (E-Mail-Versand, Newsletter, Kontakt)
  tests/database/        Datenbank-Tests
  seed.sql               Beispieldaten – nur lokal
docs/                    Dokumentation
```
