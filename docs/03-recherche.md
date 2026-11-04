# Recherche: Zero-Cost-Dienste

[← Zur Übersicht](../DOCUMENTATION.md)

## Vergleich der Dienste

> Die Grenzen der kostenlosen Tarife ändern sich häufig. Vor dem produktiven
> Einsatz auf den offiziellen Preisseiten gegenprüfen ([Quellen](#quellen)).

### Backend (Auth, Datenbank, Storage, Funktionen)

| Kriterium | **Supabase Free** ✅ | Firebase Spark | Firebase Blaze |
|---|---|---|---|
| Auth | bis 50.000 aktive Nutzer/Monat | ✅ | ✅ |
| Datenbank | Postgres, 500 MB | Firestore, 1 GiB | ✅ |
| Datei-Speicher | 1 GB | ❌ seit 2024/2026 nur mit Blaze | ✅ mit Freikontingent |
| Server-Funktionen | Edge Functions, 500.000 Aufrufe/Monat | ❌ nur mit Blaze | ✅ |
| Kreditkarte | **Nein** | Nein | **Ja** |
| Haken | Pause nach 7 Tagen Inaktivität; keine täglichen Backups | Kein Bild-Upload, kein Newsletter-Versand | Kosten nicht hart gedeckelt |

### E-Mail / Newsletter

| Kriterium | **Brevo Free** ✅ | Mailchimp Free |
|---|---|---|
| Versandlimit | 300 Mails/Tag (~9.000/Monat) | 500 Mails/Monat, 250/Tag |
| Kontakte | großzügig (Quellen uneinig) | 250 |
| API | ✅ | ✅ |
| Haken | Brevo-Logo in den Mails | Seit 2026 stark gekürzt |

### Hosting

| Kriterium | **Cloudflare Pages** ✅ | Netlify Free | Vercel Hobby | GitHub Pages |
|---|---|---|---|---|
| Bandbreite | für statische Dateien unbegrenzt | 100 GB/Monat | 100 GB/Monat | 100 GB/Monat (weich) |
| Kommerziell | ✅ | ✅ | ⚠️ nein | ⚠️ nicht für Shops |

### Stripe

Bezahlen ist laut Aufgabe nicht gefordert. Bei Geschenken und frei wählbaren
Spenden wäre eine feste Online-Zahlung sogar hinderlich. Stripe hat keine
Grundgebühr und bleibt als Erweiterung möglich ([Erweiterungen](11-erweiterungen-und-zeitplan.md)).

### GitHub Student Developer Pack

Es enthält u. a. Domain-Gutscheine und Cloud-Guthaben. Das ist nützlich für das
erste Jahr, aber **nicht nachhaltig**, weil der Kunde danach zahlen müsste.
Deshalb baut das Konzept nicht darauf auf.

## Kosten und Grenzen

| Posten | Kosten pro Jahr |
|---|---|
| Domain (z. B. `.de`) | ca. 5–15 € |
| Cloudflare Pages | 0 € |
| Supabase Free | 0 € |
| Brevo Free | 0 € |
| GitHub (Repository, Actions) | 0 € |
| **Summe** | **ca. 5–15 € (Budget: 24 €)** ✅ |

| Grenze | Ab wann | Nächster Schritt |
|---|---|---|
| Brevo 300 Mails/Tag | > 300 Abonnenten | Versand auf mehrere Tage verteilen oder Brevo Starter |
| Supabase 1 GB Speicher | mehrere tausend Bilder | Bilder vergebener Stücke löschen oder Supabase Pro |
| Supabase 5 GB Traffic/Monat | sehr viele Besucher | Bilder über Cloudflare cachen |
| Supabase Pause nach 7 Tagen | ohne Besucher | Keep-Alive per GitHub Actions (E21) |
| Supabase ohne Backups | immer | Optionaler Dump per GitHub Actions |

## Quellen

- Supabase Preise: <https://supabase.com/pricing> · [automationatlas.io](https://automationatlas.io/answers/supabase-free-tier-limits-2026/), [dev.to](https://dev.to/mahdi_benrhouma_fe1c6005/supabase-free-tier-limits-in-2026-what-you-actually-get-and-when-you-will-hit-them-4mhe)
- Firebase Storage erfordert Blaze: [Firebase FAQ](https://firebase.google.com/docs/storage/faqs-storage-changes-announced-sept-2024)
- Brevo Preise: <https://www.brevo.com/pricing/> · [techradar.com](https://www.techradar.com/pro/software-services/brevo-review)
- Mailchimp Kürzungen 2026: [beehiiv.com](https://www.beehiiv.com/blog/navigating-mailchimp-s-new-free-limits-essential-updates-for-newsletter-owners), [dreamlit.ai](https://dreamlit.ai/blog/mailchimp-review)
- Cloudflare Pages Limits: <https://developers.cloudflare.com/pages/platform/limits>
- Supabase lokale Entwicklung: <https://supabase.com/docs/guides/local-development>
