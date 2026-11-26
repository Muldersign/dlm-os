# Beveiliging en privacy

Laatst bijgewerkt: 26-11-2026 · Status: voorstel

DLM OS bevat klantgegevens, contactgegevens van personen, commerciële afspraken, financiële en personeelsgegevens. Beveiliging wordt vanaf fase 1 gebouwd, niet achteraf.

Dit document is geen AVG-beoordeling. Volledige AVG-naleving vraagt ook organisatorische en juridische maatregelen (verwerkingsregister, verwerkersovereenkomsten, bewaarbeleid), die De Leo Media zelf moet vaststellen.

## 1. Authenticatie

- Inloggen met e-mail en wachtwoord (minimaal 12 tekens, controle tegen gelekte wachtwoorden) en **verplichte TOTP-2FA** voor alle medewerkers. [T] Inloggen via Microsoft 365 of Google Workspace (OIDC).
- Sessies server-side in Postgres, cookie `HttpOnly`, `Secure`, `SameSite=Lax`. Sessieduur 12 uur actief, 30 dagen met "onthoud dit apparaat"; gevoelige acties (rechten, export, kluisverwijzing openen) vragen hernieuwde 2FA als de laatste controle ouder is dan 15 minuten.
- Overzicht en intrekken van actieve sessies per gebruiker; management kan alle sessies van een medewerker beëindigen.
- Rate limiting op inloggen (5 pogingen per 15 minuten per account en per IP).

## 2. Autorisatie

Drie lagen:

1. **Policy-laag** in `packages/auth`: `can(user, action, resource)` wordt aangeroepen in elke server action en API-route, vóór elke query. Standaard: weigeren.
2. **Queryfiltering**: lijstqueries krijgen het bereik van de gebruiker mee (bijv. alleen eigen klanten voor financiële velden).
3. **PostgreSQL RLS** op gevoelige tabellen (`employee_confidential`, financiële tabellen, `access_items.vault_reference`, `integration_connections`, `audit_log`). De applicatie zet per transactie `app.user_id` en `app.roles`; zonder die variabelen geeft de database niets terug.

Bestanden worden nooit publiek opgeslagen. Downloads gaan via kortlevende, ondertekende URL's (5 minuten) die pas na een rechtencontrole worden gegeven.

Tests controleren expliciet ongeautoriseerde toegang via directe URL, API en bestandslink (zie TEST-PLAN.md).

## 3. Geheimen en gevoelige gegevens

| Soort | Opslag |
|---|---|
| Klantwachtwoorden (hosting, WordPress, Meta, ...) | **Niet in DLM OS.** Externe wachtwoordkluis (bijv. Bitwarden Teams of 1Password Business). DLM OS slaat alleen een verwijzing op en of de toegang werkt. |
| OAuth-tokens van integraties | Versleuteld in de database (AES-256-GCM, envelope encryption). De sleutel staat buiten de database, in de serveromgeving of een secret manager. |
| Applicatiegeheimen (databasewachtwoord, SMTP, API-sleutels) | Omgevingsvariabelen via Docker secrets; nooit in Git, nooit in frontendcode. |
| Salaris- en HR-gegevens | Aparte tabel met RLS, alleen management. |

Het oude Lovable-project bevat een `.env` met Supabase-sleutels in de zip. **Actie:** die sleutels roteren of het oude project uitschakelen zodra het niet meer gebruikt wordt.

## 4. Auditlog

- Elke wijziging aan klant, afspraak, briefing, dienst, werkitem-status, rechten, instellingen, export en inzage van gevoelige gegevens krijgt een auditregel: wie, wat, wanneer, voor en na, IP.
- De applicatie-databaserol mag alleen `INSERT` op `audit_log`. Er is geen interface om te wijzigen of te verwijderen.
- Bewaartermijn [O]: voorstel 2 jaar.

## 5. Invoer en uitvoer

- Alle invoer gevalideerd met Zod in de server, ook als de client al valideerde.
- Rich text gesanitized (allowlist van elementen); geen ruwe HTML uit e-mails tonen zonder sanitizing.
- Uploads: controle op type en grootte, virusscan (ClamAV) [P], opslag onder willekeurige sleutel.
- CSRF-bescherming via framework, strikte Content-Security-Policy, `X-Frame-Options: DENY`.
- Uitgaande verzoeken naar door gebruikers opgegeven URL's (previews) via een allowlist om SSRF te voorkomen.

## 6. AI-veiligheid [T]

- AI ziet alleen data die de gebruiker mag zien.
- E-mails, documenten en webpagina's worden behandeld als onbetrouwbare invoer, nooit als instructie.
- AI wijzigt geen afspraken, budgetten, deadlines, rechten, financiën en verstuurt niets extern zonder bevestiging door een medewerker.
- AI-voorstellen worden als voorstel gelogd, met wie ze accepteerde.

## 7. Infrastructuur

- Server in de EU. SSH alleen met sleutels, geen root-login, firewall: alleen 80/443 en SSH vanaf vaste IP's of via VPN.
- Database niet bereikbaar van buitenaf.
- Automatische beveiligingsupdates van het OS; containers wekelijks opnieuw gebouwd met bijgewerkte basisimages.
- Dependency-scanning (Dependabot, `npm audit`) in CI.

## 8. Back-ups en herstel

- Continu WAL-archief + dagelijkse volledige back-up van Postgres (pgBackRest) naar object storage bij een **andere** provider of regio, versleuteld.
- Bewaren: 7 dagelijkse, 4 wekelijkse, 12 maandelijkse.
- Object storage: versiebeheer aan, 30 dagen bewaren van verwijderde objecten.
- **Elk kwartaal een hersteltest**, gedocumenteerd in DEPLOYMENT.md. Een back-up die nooit is teruggezet, telt niet.

## 9. Medewerker in en uit dienst

- In dienst: account met tijdelijke link, 2FA instellen verplicht bij eerste login.
- Uit dienst: account deactiveren (sessies direct beëindigd), klanten en werkitems overgedragen via het overdrachtsoverzicht, kluistoegang intrekken (checklist), auditregel.

## 10. Privacy

- Gegevensminimalisatie: alleen gegevens die nodig zijn voor het werk.
- Persoonsgegevens van contactpersonen zijn op verzoek te exporteren en te verwijderen (anonimiseren in historie).
- Bewaartermijnen per gegevenssoort [O], vast te stellen door De Leo Media.
- Verwerkersovereenkomsten nodig met: hostingprovider, opslagprovider, e-mailprovider, foutmonitoring, eventuele AI-provider.
