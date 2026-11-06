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

## Handy-Ansicht testen

Ein Browserfenster lässt sich am Mac nicht schmaler als etwa 500 px ziehen – Handys sind 360–430 px breit.
- **Chrome:** `⌘ ⌥ I` (Entwicklertools), dann `⌘ ⇧ M` und oben ein Gerät wählen (z. B. iPhone 14)
- **Safari:** *Entwickler → Responsive Design-Modus* (Menü „Entwickler“ unter *Einstellungen → Erweitert* einschalten)

## Befehle

| Befehl | Was er tut |
|---|---|
| `npm run dev` | Website lokal starten (http://localhost:5173) |
| `npm run db:start` / `npm run db:stop` | Supabase lokal starten/stoppen (Docker muss laufen) |
| `npm run db:reset` | Datenbank neu aufbauen und Beispieldaten laden. **Löscht alle lokalen Daten**, auch selbst angelegte Konten |
| `npm run db:test` | Datenbank-Tests ausführen (`supabase/tests/database`). Sie laufen in einer Transaktion und ändern nichts, erwarten aber den Stand der Beispieldaten |
| `npm run db:test:clean` | **Löscht alle lokalen Daten** (auch selbst angelegte Konten), lädt die Beispieldaten neu und testet |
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

> **Wichtig:** Lokal werden **keine echten E-Mails** verschickt – auch nicht an echte Adressen.
> Alle Mails (Registrierung, Passwort, Newsletter, Anfragen) liegen in Mailpit.
> Wer sich lokal mit der eigenen Adresse registriert, findet den Bestätigungslink dort.
> Mailpit speichert nur im Arbeitsspeicher: Nach `npm run db:stop`/`db:start` ist das Postfach leer.
> Dann beim Anmelden „Bestätigungsmail erneut senden“ nutzen.

| Rolle | E-Mail | Passwort |
|---|---|---|
| Admin | `admin@flohmarkt.local` | `flohmarkt-admin` |
| Kunde | `kunde@flohmarkt.local` | `flohmarkt-kunde` |

Die Test-Konten entstehen aus `supabase/seed.sql` und gibt es nur lokal. Ihre Passwörter erfüllen die neuen Passwort-Regeln (E69) nicht – das macht nichts, die Regeln gelten nur beim Festlegen eines neuen Passworts.

## Edge Functions lokal

```bash
cp supabase/functions/.env.example supabase/functions/.env   # einmalig
npx supabase functions serve                                 # startet alle Funktionen
```

Ohne `BREVO_API_KEY` landen alle Mails in Mailpit. Der zeitgesteuerte Versand
(pg_cron → outbox-send) funktioniert lokal ebenfalls; Adresse und Geheimnis
setzt `seed.sql` im Vault.

## Checkliste für die Veröffentlichung

**1. Brevo** (kostenlos, ohne Kreditkarte)
- Konto anlegen, Absenderadresse bzw. Domain bestätigen (SPF/DKIM-Einträge bei der Domain eintragen, sonst landen Mails im Spam)
- API-Schlüssel erzeugen (für die Edge Functions)
- SMTP-Zugangsdaten notieren (für Supabase Auth)

**2. Supabase** (Free, Region EU)
```bash
npx supabase login
npx supabase link --project-ref <projekt-ref>
npx supabase db push                      # alle Migrationen inkl. Spenden-Empfänger
npx supabase config push                  # Auth-Einstellungen und deutsche Mail-Vorlagen
npx supabase functions deploy             # alle Edge Functions
npx supabase secrets set \
  SITE_URL=https://freundlicher-flohmarkt.de \
  MAIL_FROM_NAME="Ein freundlicher Flohmarkt" \
  MAIL_FROM_EMAIL=post@freundlicher-flohmarkt.de \
  BREVO_API_KEY=<schlüssel> \
  OUTBOX_SECRET=<langer-zufallswert>
```
- Im Dashboard unter *Authentication → URL Configuration*: Site URL und Redirect URLs auf die echte Domain setzen
- Unter *Authentication → SMTP Settings*: Brevo-SMTP eintragen (E52)
- Im SQL-Editor einmalig die Werte für den zeitgesteuerten Versand im Vault speichern:
```sql
select vault.create_secret('https://<projekt-ref>.supabase.co', 'project_url');
select vault.create_secret('<derselbe-langer-zufallswert>', 'outbox_secret');
```
- Admin-Konto: auf der Website registrieren, dann im SQL-Editor
  `update profiles set role = 'admin' where id = (select id from auth.users where email = '<adresse>');`

**3. Cloudflare Pages**
- Repository verbinden, Build-Befehl `npm run build`, Ausgabeordner `dist`
- Umgebungsvariablen `VITE_SUPABASE_URL` und `VITE_SUPABASE_ANON_KEY` aus dem Supabase-Dashboard
- Eigene Domain verbinden

**4. Prüfen:** registrieren (Mail kommt an?), Anfrage senden, Newsletter anmelden, Kontaktformular.

## Automatische Prüfungen (GitHub Actions)

| Workflow | Wann | Was |
|---|---|---|
| `ci.yml` | bei jedem Push und Pull Request | **Frontend:** Lint, Tests, Build · **Edge Functions:** `deno check` · **Datenbank:** Supabase in Docker starten, alle Migrationen und Beispieldaten einspielen, pgTAP-Tests |
| `keep-alive.yml` | alle 3 Tage (und von Hand) | Fragt die Online-Datenbank an, damit Supabase Free nicht pausiert. Braucht die Repository-Secrets `SUPABASE_URL` und `SUPABASE_ANON_KEY` |

Ergebnisse: auf GitHub unter **Actions**. Ein rotes ✗ am Commit heißt: etwas prüfen, bevor es online geht.

> **Keep-Alive und GitHub:** In öffentlichen Repositories pausiert GitHub zeitgesteuerte
> Workflows nach 60 Tagen ohne Commit und schickt vorher eine E-Mail. Dann unter
> *Actions → Keep-Alive → Enable workflow* wieder einschalten.

## Qualität (Lighthouse, Produktions-Build)

Gemessen am 05.11.2026 mit Lighthouse 12 auf der Produktions-Version (`npm run build`, `vite preview`):

| Seite | Ladezeit | Barrierefreiheit | Gute Praxis | Suchmaschinen |
|---|---|---|---|---|
| `/` | 94 | 100 | 100 | 100 |
| `/stuecke` | 92 | 100 | 100 | 100 |
| `/stuecke/:slug` | 90 | 100 | 100 | 100 |
| `/kontakt` | 93 | 100 | 100 | 100 |

Cloudflare Pages liefert die Seite zusätzlich komprimiert über ein weltweites Netz aus; online sind die Ladezeiten eher besser.
