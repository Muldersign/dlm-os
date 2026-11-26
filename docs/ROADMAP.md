# Roadmap

Laatst bijgewerkt: 26-11-2026

Iedere fase levert een stabiele, bruikbare uitbreiding op. Een fase is pas af als de acceptatiecriteria aantoonbaar gehaald zijn (getest, zie TEST-PLAN.md). Doorlooptijden zijn een eerste inschatting [A] bij één full-time ontwikkelaar met wekelijkse feedback van De Leo Media.

| Fase | Inhoud | Inschatting | Status |
|---|---|---|---|
| 0 | Product discovery | 1-2 weken | Grotendeels af, open vragen in DECISIONS |
| 1 | Technisch fundament | 2-3 weken | **Kern gebouwd** + Docker-opzet getest, open: CI, staging, mail |
| 2 | Centrale klantomgeving | 3-4 weken | **Kern gebouwd**, open: import werkoverzicht, briefingversies |
| 3 | Interne samenwerking | 3-4 weken | **Kern gebouwd**, open: dagelijkse samenvattingsmail, pilot |
| → | **Versie 1 live** (fase 1 t/m 3) | ≈ 8-12 weken | |
| 4 | Workflows, catalogus, werkperiodes, goedkeuringen, onboarding, bestanden | 4-6 weken | |
| 5 | Persoonlijke werkplek uitgebreid, planning, capaciteit, uren, afwezigheid | 4 weken | |
| 6 | Disciplines (web, SEO/GEO, ads, social, foto/video, vormgeving) | 6-8 weken | |
| 7 | Sales, offertes, contracten, meerwerk, financieel | 5-6 weken | |
| 8 | Communicatie, e-mail, klantupdates, klantportaal | 5-6 weken | |
| 9 | Integraties en automatiseringen | doorlopend | |
| 10 | AI en managementinformatie | 4-6 weken | |
| 11 | Doorontwikkeling | doorlopend | |

## Fase 0: Product discovery

- [x] Masteropdracht ontvangen
- [x] Team en rollen geïnventariseerd
- [x] Documentatieset opgezet
- [ ] Antwoorden op openstaande vragen (DECISIONS.md)
- [ ] Akkoord op architectuur (DEC-003) en hosting (DEC-004)
- [ ] Repository en hosting beschikbaar
- [ ] Huidig werkoverzicht ontvangen voor importanalyse
- [ ] Klikbaar prototype van werkplek, klantomgeving en overdracht, getest met Rianne en Glenn

**Acceptatie:** De Leo Media heeft de productspecificatie van versie 1 goedgekeurd.

## Stand 26-11-2026

| Onderdeel | Status | Bewijs |
|---|---|---|
| Inloggen + verplichte 2FA (TOTP, herstelcodes) | Gebouwd | Handmatig te testen; e2e draait met 2FA uit |
| Rechten server-side | Gebouwd | Integratietests: buitenstaander, projectmanager wisselen, acties op andermans verzoek |
| Auditlog append-only | Gebouwd | Integratietest: update en delete geweigerd |
| Klanten, klantkaart, historie, bevestigd | Gebouwd | E2E overdracht stap 1-2 |
| Diensten, klantteam, contactpersonen, afspraken | Gebouwd | E2E stap 3, A7-scenario |
| Startklaar per dienst | Gebouwd | E2E: overdracht geweigerd zolang niet startklaar |
| Werkitems met volledige statusflow | Gebouwd | 15 unit tests + E2E overdracht van begin tot eind |
| Werklog met snelinvoer | Gebouwd | Unit tests parser, E2E werklog met tijd |
| Communicatie opsplitsen in opvolgingen | Gebouwd | E2E A7 Carwash (5 opvolgingen, bron terug te vinden) |
| Inbox, herinnering, escalatie | Gebouwd | Integratietest: escalatie één keer, ook bij dubbel draaien |
| Dagelijkse samenvattingsmail | Nog niet | Vereist SMTP (Q11) |
| Import huidig werkoverzicht | Nog niet | Vereist het bestand (Q7) |
| Docker, CI, staging, back-ups | Nog niet | Vereist hosting (DEC-004) en repository |

## Fase 1: Technisch fundament

Monorepo, Docker-ontwikkelomgeving, CI (lint, typecheck, tests), Postgres + migraties, Better Auth met verplichte 2FA, policy-laag, auditlog, designsysteem (tokens + basiscomponenten), app-shell (zijbalk, topbar, Ctrl K), medewerkers en rollen, instellingen, staging-omgeving, back-ups met hersteltest.

**Acceptatie:** inloggen met 2FA op staging; rechten aantoonbaar server-side getest; back-up hersteld op een schone server; Lighthouse toegankelijkheid ≥ 95 op de shell.

## Fase 2: Centrale klantomgeving

CRM-overzicht, klantkaart (vier blokken, eigen velden, historie, bevestigd), contactpersonen, klantteam, briefings (algemeen + dienst) met volledigheid en versies, diensten per klant, projecten en fasen (vaste lijst per diensttype), werklogboek met snelinvoer, import van bestaande klanten.

**Acceptatie:** alle huidige klanten geïmporteerd; elke klant heeft één projectmanager; werklog vastleggen < 30 s gemeten; wijzigingshistorie toont vorige waarden.

## Fase 3: Interne samenwerking

Werkitems (alle soorten, alle statussen), reactiestatus, afhankelijkheden met cyclusdetectie, blokkades, overdracht met briefingcontrole, wachtlijsten (zeven overzichten), communicatietijdlijn met opsplitsen, inbox, dagelijkse samenvatting, escalatie bij overschrijding, Mijn werkplek.

**Acceptatie:** testscenario 1 (TEST-PLAN §3) volledig groen; JAV- en A7-scenario's groen met testdata; twee weken pilot met het hele team zonder interne werkafspraken via WhatsApp.

## Fase 4 t/m 11

Inhoud zoals masteropdracht §51. Detailplanning en acceptatiecriteria worden per fase uitgewerkt vóór de start van die fase, op basis van ervaringen met versie 1.
