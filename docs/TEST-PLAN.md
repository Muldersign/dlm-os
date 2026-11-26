# Testplan

Laatst bijgewerkt: 26-11-2026

Een functionaliteit is pas af als hij werkt en getest is, van interface tot database.

## 1. Testniveaus

| Niveau | Tool | Wat | Wanneer |
|---|---|---|---|
| Unit | Vitest | Businesslogica in `packages/domain`: statusmachine, "wie is aan zet", voortgang, cyclusdetectie, rechten (`can`) | Elke commit (CI) |
| Integratie | Vitest + echte Postgres (Docker) | Repositories, transacties, constraints, RLS, idempotentie van jobs | Elke commit (CI) |
| End-to-end | Playwright | Hele workflows in de browser, meerdere gebruikers | Elke pull request |
| Toegankelijkheid | axe-core in Playwright | Elk hoofdscherm | Elke pull request |
| Handmatig | Checklist | Responsive, sneltoetsen, gebruiksgemak met echte gebruikers | Per fase |

## 2. Vaste controlepunten per functie

Opslag · relaties · na refresh · zoeken · filters · autorisatie · responsive · laadstatus · foutmelding · lege staat · deeplink · historie · notificatie · automatisering · afhankelijkheden · toegankelijkheid · performance.

## 3. Scenario 1: overdracht van begin tot eind (hoofdscenario)

Gebruikers: PM (testaccount "Rianne test"), specialist ("Glenn test"). Testklant `TEST · Bakkerij De Korst`.

| # | Stap | Verwacht resultaat |
|---|---|---|
| 1 | PM maakt klant aan | Klant bestaat, PM is projectmanager, auditregel |
| 2 | PM vult klantkaart in | Waarden en historie opgeslagen, zichtbaar na refresh |
| 3 | PM voegt dienst Website toe | Dienst actief, dienstbriefing aangemaakt |
| 4 | Systeem genereert briefing en projectfasen | Project met fasen, volledigheid toont ontbrekende verplichte velden |
| 5 | PM draagt project over aan specialist | Werkitem soort overdracht; PM ziet het onder "Ik wacht op", specialist onder "Wacht op mij"; melding bij specialist |
| 6 | Specialist accepteert met verwachte datum | Reactiestatus geaccepteerd; PM ziet "geaccepteerd" en de datum |
| 7 | Specialist vraagt info op veld "hosting" | Verzoek terug bij PM met verwijzing naar het veld; overdracht status "wacht op collega" |
| 8 | PM vult veld aan | Verzoek afgerond; specialist krijgt melding met oude en nieuwe waarde |
| 9 | Specialist voert werk uit | Werkitems in uitvoering |
| 10 | Specialist legt werk vast (45 min) | Eén werklogregel; zichtbaar in klant, project, werkitem |
| 11 | Voortgang | Projectvoortgang herberekend volgens formule |
| 12 | PM ontvangt terugkoppeling | Bij opleveren: PM ziet "wacht op mij: interne controle" |
| 13 | Klantupdate voorbereid [fase 8] | Concept bevat werklogregels gemarkeerd als zichtbaar |
| 14 | Klant ontvangt update [fase 8] | Verzonden versie in communicatietijdlijn |
| 15 | Historie | Alle stappen terug te vinden in historie en auditlog |

In fase 3 lopen stap 1 tot en met 12 en stap 15. Stap 13 en 14 worden toegevoegd in fase 8.

## 4. Scenario 2: JAV (testdata)

Testklant `TEST · JAV` met een opgeleverd websiteproject, actieve Google Ads-dienst met werkperiodes en een nieuw SEO/GEO-project. Controle: overzicht toont drie dienstblokken in de juiste levensfase; één afgerond SEO-werkitem met tijd verschijnt op de 8 plekken uit WORKFLOWS §4 zonder tweede registratie.

## 5. Scenario 3: A7 Carwash (testdata)

Eén gespreksverslag wordt opgesplitst in 5 opvolgingen van verschillende soorten. Controle: elke opvolging heeft eigen verantwoordelijke en deadline; vanuit elke opvolging is het verslag bereikbaar; verslag staat op "verwerkt" pas als alles is opgevolgd.

## 6. Negatieve en randtests

| Test | Verwacht |
|---|---|
| Specialist opent financiële URL direct | 403, geen data in response, auditregel |
| API-aanroep zonder sessie | 401 |
| Bestandslink van andere klant zonder recht | Geen ondertekende URL |
| Werkitem A hangt af van B, B van A | Geweigerd met uitleg |
| Werkperiode-job draait twee keer | Eén periode |
| Automatisering triggert zichzelf | Stopt bij ketendiepte 3, fout gelogd |
| Twee gebruikers bewerken hetzelfde veld | Tweede krijgt conflict met beide waarden |
| Synchronisatie faalt (integratie) | Retry, daarna status fout, melding beheerder, geen halve data |
| Tweede projectmanager toevoegen | Geweigerd door constraint |
| Medewerker gedeactiveerd | Sessies direct ongeldig |

## 7. Testdata

Alleen in ontwikkeling en staging, herkenbaar met `TEST ·` en `is_test_data = true`. Productie bevat nooit seed-data.
