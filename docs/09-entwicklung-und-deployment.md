# Lokale Entwicklung und Deployment

[← Zur Übersicht](../DOCUMENTATION.md)

Entwickelt wird **zuerst komplett lokal** (E17). Konten bei Supabase, Brevo und
Cloudflare braucht es erst zum Deployment.

```mermaid
flowchart LR
    subgraph Lokal["Lokal (Mac)"]
        Dev["npm run dev<br/>localhost:5173"]
        SBL["npx supabase start<br/>(Docker)"]
        Mailpit["Mailpit<br/>Test-Postfach"]
        Dev --> SBL --> Mailpit
    end
    subgraph Repo["GitHub"]
        Code["Quellcode<br/>+ supabase/migrations"]
        CI["CI: Lint, Tests, Build"]
    end
    subgraph Online
        CFP["Cloudflare Pages"]
        SBO["Supabase Free"]
        BR["Brevo"]
    end
    Lokal -->|git push| Code --> CI
    CI -->|automatischer Build| CFP
    Code -->|supabase db push| SBO
    SBO --> BR
```

| Baustein | Lokal | Online |
|---|---|---|
| Frontend | `npm run dev` | Cloudflare Pages |
| Datenbank, Auth, Storage | `npx supabase start` (braucht Docker) | Supabase Free, Region EU |
| Edge Functions | `npx supabase functions serve` | `npx supabase functions deploy` |
| E-Mails | Mailpit im Browser, nichts wird echt verschickt | Brevo |
| Datenbank-Struktur | `supabase/migrations/*.sql` | dieselben Dateien per `supabase db push` |
| Testdaten | `supabase/seed.sql` (Beispiel-Stücke, Blog, Admin-Konto) | – |

**Voraussetzungen lokal:** Node.js, Docker Desktop oder OrbStack. Die
Supabase-CLI läuft über `npx` und muss nicht installiert werden.

## Befehle

| Befehl | Was er tut |
|---|---|
| `npm run dev` | Website lokal starten (http://localhost:5173) |
| `npm run db:start` / `npm run db:stop` | Supabase lokal starten/stoppen (Docker muss laufen) |
| `npm run db:reset` | Datenbank neu aufbauen und Beispieldaten laden |
| `npm run db:test` | Datenbank-Tests (`supabase/tests/database`) |
| `npm run db:types` | TypeScript-Typen aus der Datenbank erzeugen (nach jeder Migration) |
| `npm test` | Frontend-Tests (Vitest) |
| `npm run lint` | Code-Prüfung (oxlint) |
| `npm run build` | Produktions-Build nach `dist/` |

## Lokale Adressen und Test-Konten

| Was | Adresse |
|---|---|
| Website | http://localhost:5173 |
| Supabase Studio (Daten ansehen) | http://127.0.0.1:54323 |
| Mailpit (alle E-Mails, z. B. Bestätigungslinks) | http://127.0.0.1:54324 |

| Rolle | E-Mail | Passwort |
|---|---|---|
| Admin | `admin@flohmarkt.local` | `flohmarkt-admin` |
| Kunde | `kunde@flohmarkt.local` | `flohmarkt-kunde` |

Die Test-Konten entstehen aus `supabase/seed.sql` und gibt es nur lokal.
