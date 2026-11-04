# Recherche: Welche Dienste passen in das „Zero-Cost“-Konzept?

> Stand: November 2026. Die Grenzen der kostenlosen Tarife ändern sich häufig.
> Vor dem produktiven Einsatz bitte auf den offiziellen Preisseiten gegenprüfen
> (Links unten).

## Ausgangslage

| Vorgabe | Bedeutung für die Technik |
|---|---|
| Max. 2 €/Monat bzw. 24 €/Jahr | Davon geht der Großteil an die Domain. Für Server bleibt **0 €**. |
| **Keine Kreditkarte** (Entscheidung der Auftraggeberin) | Alle Dienste, die für ihren kostenlosen Tarif eine hinterlegte Zahlungsmethode verlangen, fallen weg. |
| Deadline zwei Wochen | Fertige Bausteine (Auth, Datenbank, Storage) statt Eigenbau. |
| Danach keine Wartung | Möglichst wenige Dienste, keine Server, die man patchen muss. |

## Benötigte Bausteine

1. Hosting für das Frontend
2. Benutzer-Login (Registrierung, Anmeldung, Admin-Rolle)
3. Datenbank (Artikel, Produkte, Abonnenten, Bestellanfragen)
4. Datei-Speicher (Produkt- und Blogbilder)
5. Ein Stück Server-Code für alles, was geheime Schlüssel braucht (Newsletter-Versand)
6. Ein Dienst für den E-Mail-Versand

## Vergleich: Backend (Auth, Datenbank, Storage, Funktionen)

| Kriterium | **Supabase Free** | Firebase Spark | Firebase Blaze |
|---|---|---|---|
| Auth | ✅ bis 50.000 aktive Nutzer/Monat | ✅ | ✅ |
| Datenbank | ✅ Postgres, 500 MB | ✅ Firestore, 1 GiB | ✅ |
| Datei-Speicher | ✅ 1 GB | ❌ **seit 2024/2026 nur noch mit Blaze** | ✅ mit kostenlosem Kontingent |
| Server-Funktionen | ✅ Edge Functions, 500.000 Aufrufe/Monat | ❌ Cloud Functions nur mit Blaze | ✅ |
| Kreditkarte nötig | **Nein** | Nein | **Ja** |
| Rechte auf dem Server | Row Level Security (SQL) | Security Rules | Security Rules |
| Haken | Projekt wird nach **7 Tagen ohne Aktivität pausiert**; keine täglichen Backups | Kein Bild-Upload, kein Newsletter-Versand möglich | Kosten nicht hart gedeckelt (nur Budget-Warnungen) |

**Entscheidung: Supabase Free.**

- Als einzige Option deckt Supabase alle Bausteine ohne Kreditkarte ab.
- Firebase Spark scheidet aus, weil Cloud Storage (Bild-Upload) und Cloud Functions (Newsletter) den Blaze-Tarif voraussetzen. Firebase Blaze scheidet aus, weil eine Kreditkarte nötig ist.
- Postgres mit Row Level Security macht das Rollenmodell (Kunde/Admin) nachvollziehbar und lässt sich als SQL-Migration im Repository versionieren.

**Umgang mit den Haken von Supabase:**

- *Pause bei Inaktivität:* Ein GitHub-Actions-Cronjob ruft die Datenbank alle paar Tage auf (`.github/workflows/keep-alive.yml`). GitHub Actions ist für öffentliche Repositories kostenlos und hat für private ein Freikontingent.
- *Keine Backups:* Ein GitHub-Actions-Job erstellt regelmäßig einen Datenbank-Dump (optional, siehe Doku).
- *500 MB Datenbank / 1 GB Speicher:* Für einen Flohmarkt mit einigen hundert Stücken reicht das gut. Bilder werden vor dem Upload im Browser verkleinert und als WebP gespeichert (ca. 100–200 KB pro Bild → Platz für mehrere tausend Bilder).

## Vergleich: E-Mail / Newsletter

| Kriterium | **Brevo Free** | Mailchimp Free | Eigener SMTP |
|---|---|---|---|
| Versandlimit | **300 Mails/Tag** (~9.000/Monat) | 500 Mails/Monat, 250/Tag | je nach Anbieter |
| Kontakte | großzügig (Quellen uneinig, mind. mehrere tausend) | **250** | – |
| API für Versand aus eigenem Code | ✅ | ✅ | ✅ |
| Kreditkarte nötig | Nein | Nein | – |
| Haken | Brevo-Logo in den Mails | Seit 2026 stark gekürzt | Zustellbarkeit schwierig, Wartung |

**Entscheidung: Brevo** über die Transaktions-API.

- Abonnenten werden in **unserer eigenen Datenbank** gespeichert, nicht nur bei Brevo. Damit bleibt der Mail-Dienst austauschbar und die Statistik im Admin-Bereich funktioniert ohne fremde API.
- Brevo dient nur als „Briefträger“. Der API-Schlüssel liegt als Secret in der Supabase Edge Function, nie im Browser.
- Mailchimp ist mit 250 Kontakten zu klein, falls die Plattform wächst.

## Vergleich: Hosting für das Frontend

| Kriterium | **Cloudflare Pages** | Netlify Free | Vercel Hobby | GitHub Pages |
|---|---|---|---|---|
| Bandbreite | für statische Dateien unbegrenzt | 100 GB/Monat | 100 GB/Monat | 100 GB/Monat (weich) |
| Builds | 500/Monat | 300 Build-Minuten | ausreichend | über Actions |
| Eigene Domain + HTTPS | ✅ | ✅ | ✅ | ✅ |
| Kommerzielle Nutzung | ✅ | ✅ | ⚠️ Hobby-Tarif nur nicht-kommerziell | ⚠️ nicht für Shops gedacht |
| Kreditkarte | Nein | Nein | Nein | Nein |

**Entscheidung: Cloudflare Pages.** Die Bandbreite ist für statische Dateien unbegrenzt, kommerzielle Nutzung ist erlaubt, und die Seite wird bei jedem Push automatisch gebaut. Vercel Hobby scheidet aus, weil ein Shop als kommerzielle Nutzung gilt.

## Stripe

Bezahlen ist laut Aufgabe ausdrücklich nicht gefordert. Für einen Flohmarkt im Freundes- und Bekanntenkreis passt ohnehin besser: Der „Kauf“-Button erzeugt eine **Anfrage**, das Stück wird reserviert, und Übergabe und Bezahlung werden persönlich vereinbart (bar bei Abholung, Überweisung, PayPal). Da ein Teil der Stücke verschenkt oder gegen eine frei wählbare Spende abgegeben wird, wäre eine feste Online-Zahlung hier sogar hinderlich. Stripe hat keine Grundgebühr und könnte später über *Payment Links* oder *Checkout* ergänzt werden (siehe `docs/erweiterungen.md`).

## GitHub Student Developer Pack

Enthält u. a. Gutscheine für Domains (z. B. Namecheap, .me-Domain für ein Jahr) und Cloud-Guthaben. Nützlich für das erste Jahr, aber **nicht nachhaltig**: Nach dem Studium bzw. nach Ablauf müsste der Kunde zahlen. Deshalb baut das Konzept nicht darauf auf.

## Kostenübersicht

| Posten | Kosten pro Jahr |
|---|---|
| Domain (z. B. `.de`) | ca. 5–15 € |
| Cloudflare Pages | 0 € |
| Supabase Free | 0 € |
| Brevo Free | 0 € |
| GitHub (Repository, Actions) | 0 € |
| **Summe** | **ca. 5–15 € (Budget: 24 €)** ✅ |

## Wann die kostenlosen Tarife nicht mehr reichen

| Grenze | Ab wann | Nächster Schritt |
|---|---|---|
| Brevo 300 Mails/Tag | > 300 Abonnenten | Versand auf mehrere Tage verteilen (eingebaut) oder Brevo Starter |
| Supabase 1 GB Speicher | mehrere tausend Bilder | Alte Bilder verkaufter Artikel löschen oder Supabase Pro |
| Supabase 5 GB Traffic/Monat | sehr viele Besucher | Bilder über Cloudflare cachen |

## Quellen

- Supabase Preise: <https://supabase.com/pricing> · Zusammenfassung: [automationatlas.io](https://automationatlas.io/answers/supabase-free-tier-limits-2026/), [dev.to](https://dev.to/mahdi_benrhouma_fe1c6005/supabase-free-tier-limits-in-2026-what-you-actually-get-and-when-you-will-hit-them-4mhe)
- Firebase Storage erfordert Blaze: [Firebase FAQ](https://firebase.google.com/docs/storage/faqs-storage-changes-announced-sept-2024)
- Brevo Preise: <https://www.brevo.com/pricing/> · [techradar.com](https://www.techradar.com/pro/software-services/brevo-review), [costbench.com](https://costbench.com/software/marketing-automation/brevo/free-plan)
- Mailchimp Kürzungen 2026: [beehiiv.com](https://www.beehiiv.com/blog/navigating-mailchimp-s-new-free-limits-essential-updates-for-newsletter-owners), [dreamlit.ai](https://dreamlit.ai/blog/mailchimp-review)
- Cloudflare Pages Limits: <https://developers.cloudflare.com/pages/platform/limits>
