# Masterplan De Leo Media OS

Laatst bijgewerkt: 26-11-2026 · Fase 0

## 1. Productvisie

De Leo Media OS (DLM OS) is de plek waar het werk van De Leo Media wordt georganiseerd. Klantcontact blijft via mail, telefoon en WhatsApp lopen, maar alles wat daaruit voortkomt (afspraken, verzoeken, taken, toezeggingen) staat op één plek, bij de klant.

**De kernbelofte:** iedere medewerker kan binnen enkele seconden deze vragen beantwoorden.

| Vraag | Waar in DLM OS |
|---|---|
| Wat hebben we deze klant beloofd? | Klant → Afspraken (scope uit offerte + latere toezeggingen) |
| Welke diensten neemt de klant af? | Klant → Diensten |
| Wat hebben we gedaan? | Klant → Werklogboek |
| Wat moeten we nog doen? | Klant → Werk (taken, verzoeken, werkperiodes) |
| Wie is verantwoordelijk? | Klantteam bovenaan de klant + verantwoordelijke per werkitem |
| Wie verwacht iets van mij? | Mijn werkplek → Wacht op mij |
| Van wie verwacht ik iets? | Mijn werkplek → Ik wacht op |
| Wanneer moet iets klaar zijn? | Deadline per werkitem, klantdeadline per project |
| Waar wachten we op? | Blokkades en "wacht op klant" per klant |
| Welke informatie ontbreekt? | Briefingvolledigheid en onboardingchecklist |
| Wanneer krijgt de klant een update? | Volgende klantupdate per klant (verplicht veld bij actieve diensten) |

**Succesmaat:** medewerkers besteden minder tijd aan werk organiseren. Meetbaar via: aantal WhatsApp-verzoeken intern (moet naar nul), percentage verzoeken met reactie binnen 1 werkdag, aantal achterstallige verzoeken, tijd om een verzoek vast te leggen (doel onder 30 seconden).

**Ontwerpprincipes**

1. **Eén registratie, meerdere perspectieven.** Een verzoek van Rianne aan Glenn is één record. Rianne ziet het onder "Ik wacht op", Glenn onder "Wacht op mij", de klant toont het bij "Open werk".
2. **Vastleggen is sneller dan een appje.** Elke registratie heeft maximaal 3 verplichte velden. De rest is optioneel of wordt afgeleid.
3. **Verkocht = vindbaar.** Elke dienst, elk project en elke werkperiode verwijst naar de offerteregel of contractregel waaruit hij voortkomt.
4. **Niets verdwijnt.** Afgerond werk, oude briefingversies en afgesloten diensten blijven zichtbaar in de historie.
5. **Configureren in plaats van programmeren.** Diensten, briefings, workflows, verplichte velden en automatiseringen zijn instelbaar door bevoegde medewerkers.
6. **Geen nepdata.** Geen fictieve cijfers, geen knoppen die niets doen, geen gesimuleerde integraties.

## 2. Functionele architectuur

Het platform bestaat uit een kern (de klant en het werk) met domeinen eromheen. Alle domeinen schrijven naar dezelfde database en hangen aan de klant.

```
                         ┌──────────────────────────────┐
                         │          ORGANISATIE         │
                         │ medewerkers · teams · rollen │
                         └──────────────┬───────────────┘
                                        │
 COMMERCIEEL                     KERN: DE KLANT                       UITVOERING
 ┌────────────┐      ┌───────────────────────────────────┐      ┌────────────────────┐
 │ leads      │      │ klantkaart · contactpersonen      │      │ projecten · fasen  │
 │ kansen     │─────▶│ klantteam · briefings · afspraken │◀────▶│ werkitems (taken,  │
 │ offertes   │      │ diensten (verkocht)               │      │ verzoeken, over-   │
 │ contracten │      │ communicatietijdlijn · werklogboek│      │ drachten, toezeg-  │
 └─────┬──────┘      │ bestanden · toegangen · historie  │      │ gingen)            │
       │             └───────────────┬───────────────────┘      │ werkperiodes       │
       ▼                             │                          │ goedkeuringen      │
 ┌────────────┐                      │                          └─────────┬──────────┘
 │ FINANCIEEL │◀─────────────────────┤                                    │
 │ facturatie │                      ▼                                    ▼
 │ meerwerk   │        ┌──────────────────────────┐          ┌──────────────────────┐
 │ uren       │        │ DISCIPLINES (werkruimtes)│          │ PLANNING & CAPACITEIT│
 └────────────┘        │ web · SEO/GEO · ads ·    │          │ agenda · verlof      │
                       │ social · foto/video ·    │          │ beschikbare uren     │
                       │ vormgeving               │          └──────────────────────┘
                       └──────────────────────────┘
 DWARSDOORSNIJDEND: inbox & notificaties · zoeken · automatiseringen · kennisbank ·
 integraties · auditlog · rechten · AI-assistent · managementinformatie · klantportaal
```

**Belangrijkste ontwerpkeuze [P]:** disciplines zijn geen aparte systemen. Een discipline-werkruimte (bijvoorbeeld SEO) is een gefilterde weergave op dezelfde klanten, diensten, projecten en werkitems, aangevuld met discipline-specifieke registers (paginaregister, advertentieaccounts, websiteregister, contentkalender).

## 3. Inventarisatie van modules

Prioriteit: **K** = kern, nodig in de eerste ontwikkelversie. **1-3** = latere golf.

| # | Module | Prio | Fase | Korte omschrijving |
|---|---|---|---|---|
| 1 | Authenticatie en rechten | K | 1 | Inloggen, 2FA, rollen, rechten per module en gegevenstype |
| 2 | Medewerkers en teams | K | 1 | Medewerkerskaart, disciplines, contracturen, vervanger |
| 3 | Systeeminstellingen | K | 1 | Velden, statussen, sjablonen, herinneringstermijnen |
| 4 | CRM-overzicht | K | 2 | Lijst/tabel met filters, "aan zet", eerstvolgende deadline |
| 5 | Klantkaart | K | 2 | Bedrijfs-, marketing-, huisstijl- en interne gegevens, eigen velden, wijzigingshistorie |
| 6 | Contactpersonen | K | 2 | Meerdere per klant, voorkeurskanaal |
| 7 | Klantteam | K | 2 | Projectmanager, accountmanager, specialist per dienst, vervanger |
| 8 | Briefings | K | 2 | Configureerbare briefings, volledigheid, versies, overdracht |
| 9 | Diensten (verkocht) | K | 2 | Eenmalig, doorlopend, abonnement, onderhoud, strippenkaart |
| 10 | Projecten en fasen | K | 2 | Project per dienst of losse opdracht, fasen, scope, deadlines |
| 11 | Werkitems | K | 3 | Eén model voor taken, subtaken, verzoeken, overdrachten, toezeggingen |
| 12 | Werklogboek | K | 2 | Uitgevoerd werk vastleggen in seconden, met optionele tijd |
| 13 | Communicatietijdlijn | K | 3 | Mails, gesprekken, WhatsApp-samenvattingen, omzetten naar acties |
| 14 | Inbox en notificaties | K | 3 | Actie vs. informatie, dagelijkse samenvatting |
| 15 | Mijn werkplek | K | 3 | Persoonlijk dashboard gericht op acties |
| 16 | Universeel zoeken en command palette | K | 1 | Ctrl+K: klanten, werk, mensen, acties |
| 17 | Dienstencatalogus | 1 | 4 | Diensttemplates met briefing, fasen, taken, toegangen, versies |
| 18 | Workflowbuilder | 1 | 4 | Fasen, taken, dynamische rollen, triggers, escalaties |
| 19 | Werkperiodes | 1 | 4 | Maand/kwartaal/jaar voor doorlopende diensten |
| 20 | Goedkeuringen | 1 | 4 | Intern en extern, per specifieke versie |
| 21 | Onboarding en toegangen | 1 | 4 | Checklist per dienst, handleidingen, controle |
| 22 | Bestanden en assets | 1 | 4 | Bibliotheek per klant, versies, rechten, opslaglocatie |
| 23 | Planning en capaciteit | 1 | 5 | Planningsbord, beschikbaarheid, overbelasting |
| 24 | Urenregistratie | 1 | 5 | Via werklogboek, timer, achteraf; geen dubbele uren |
| 25 | Afwezigheid en overdracht | 1 | 5 | Verlof, automatisch overdrachtsoverzicht |
| 26 | Websiteregister en webdesign | 2 | 6 | Domeinen, hosting, CMS, licenties, verlengingen |
| 27 | SEO/GEO-werkruimte | 2 | 6 | Paginaregister, bulk, CSV, nulmeting, resultaten |
| 28 | Advertising-werkruimte | 2 | 6 | Accounts, budgetten, optimalisatielogboek |
| 29 | Social/content | 2 | 6 | Contentkalender, platformversies, akkoord |
| 30 | Foto en video | 2 | 6 | Shoots, shotlists, crew, gebruiksrechten |
| 31 | Vormgeving | 2 | 6 | Opdrachten, formaten, versies |
| 32 | Sales en leads | 2 | 7 | Pipeline, kansen, opvolging |
| 33 | Offertes en contracten | 2 | 7 | Scope, uitsluitingen, versies, akkoord, verlengingen |
| 34 | Financieel en meerwerk | 2 | 7 | Omzetsoorten, MRR/ARR, facturatieverzoeken, rendement |
| 35 | Klantupdates en rapportages | 2 | 8 | Concept uit werklogboek en resultaten, verzending vastleggen |
| 36 | E-mailintegratie | 2 | 8 | Mail koppelen aan klant, omzetten naar acties |
| 37 | Klantportaal | 3 | 8 | Expliciet gedeelde informatie, goedkeuringen, aanlevering |
| 38 | Integraties | 3 | 9 | Google, Meta, Microsoft, boekhouding, webhooks |
| 39 | Automatiseringen | 3 | 9 | Trigger, voorwaarde, actie, historie, testmodus |
| 40 | Kennisbank en procedures | 3 | 9 | Wiki, gekoppeld aan taaktypes |
| 41 | AI-assistent | 3 | 10 | Vragen, samenvattingen, voorstellen, met rechten |
| 42 | Managementinformatie | 3 | 10 | Gezondheid, knelpunten, uitlegbare KPI's |

## 4. Relaties tussen modules

De belangrijkste relaties. Alles in de rechterkolom is altijd terug te herleiden naar de klant.

| Van | Naar | Relatie |
|---|---|---|
| Offerteregel | Dienst (verkocht) | Akkoord op offerte maakt diensten aan met verwijzing naar de regel |
| Dienst | Project / werkperiode | Eenmalige dienst krijgt een project, doorlopende dienst krijgt werkperiodes |
| Diensttemplate (versie) | Project | Project wordt aangemaakt uit een vaste templateversie; latere templatewijzigingen veranderen het project niet |
| Briefing | Werkitem | Ontbrekend verplicht briefingveld blokkeert gekoppelde werkitems |
| Communicatie-item | Werkitem / afspraak / kans | Omzetten behoudt de bron; vanuit het werkitem zie je het oorspronkelijke bericht |
| Werkitem | Werklog | Werk vastleggen op een werkitem telt mee voor voortgang en uren; één registratie |
| Werklog | Klantupdate | Conceptupdate gebruikt werklogregels die zichtbaar voor klant zijn gemarkeerd |
| Werkitem (afhankelijk) | Werkitem | Vertraging toont welke andere werkitems schuiven; cirkels worden geweigerd |
| Afspraak buiten scope | Meerwerk → facturatieverzoek | Meerwerk krijgt inschatting, akkoord, uitvoering, facturatieverzoek |
| Medewerker afwezig | Vervanger | Overdrachtsoverzicht en tijdelijke toewijzing |

## 5. Informatiearchitectuur en navigatie

**Zijbalk (inklapbaar) [P]**

```
WERKPLEK
  Mijn werkplek          (start)
  Inbox                  (teller = actie vereist)
  Mijn werk              (alles waar ik verantwoordelijk voor ben)
  Wachten                (Wacht op mij · Ik wacht op · Klant wacht · Wij wachten op klant)
  Planning
KLANTEN
  Klanten
  Projecten
  Werkperiodes
DISCIPLINES              (alleen zichtbaar bij relevante discipline)
  Web & websites
  SEO/GEO
  Advertising
  Social & content
  Foto & video
  Vormgeving
COMMERCIEEL              (op rechten)
  Sales
  Offertes & contracten
  Financieel
ORGANISATIE
  Team
  Kennisbank
  Automatiseringen       (beheerders)
  Management             (management)
  Instellingen           (beheerders)
```

Topbar: breadcrumbs, universele zoekbalk (Ctrl+K), knop **Vastleggen** (snel een werkitem, notitie, werklog of communicatie toevoegen vanaf elk scherm), inbox, profiel.

**Klantomgeving: dynamische tabbladen**

Vaste tabbladen: Overzicht · Klantkaart · Briefings · Diensten · Werk · Afspraken · Communicatie · Werklogboek · Bestanden · Historie.
Voorwaardelijke tabbladen (alleen bij een actieve of historische dienst van dat type): Website · SEO/GEO · Advertising · Content · Foto & video · Vormgeving.
Op rechten: Offertes · Contracten · Financieel.

## 6. Eerste realistische ontwikkelversie (versie 1)

**Doel:** binnen 2 weken na livegang lopen geen interne werkafspraken meer via WhatsApp of het huidige werkoverzicht.

**In versie 1**

- Inloggen met 2FA, medewerkers, rollen (management, medewerker, beheerder).
- Klanten met klantkaart, contactpersonen, klantteam, eigen velden, wijzigingshistorie.
- Algemene briefing en dienstbriefing met configureerbare velden, volledigheid en versies.
- Diensten per klant (eenvoudige catalogus, nog zonder workflowbuilder).
- Projecten met fasen uit een vaste lijst per diensttype.
- Werkitems: taken, subtaken, verzoeken en overdrachten met de volledige statusflow.
- Werklogboek (met optionele tijd).
- Communicatietijdlijn met "Plak bericht" en omzetten naar werkitems of afspraken.
- Mijn werkplek, inbox, dagelijkse samenvattingsmail.
- Universeel zoeken, deeplinks, auditlog.
- Import van bestaande klanten uit het huidige werkoverzicht.

**Bewust niet in versie 1:** sales, offertes, financieel, planningsbord, discipline-werkruimtes, klantportaal, integraties behalve mail-verzending, AI.

**Inschatting [A]:** 8 tot 12 weken ontwikkeltijd voor fase 1 t/m 3, afhankelijk van beschikbaarheid voor feedback.

## 7. Referentiescenario's

Zie `WORKFLOWS.md`, scenario's **JAV** (drie diensten in verschillende levensfases) en **A7 Carwash** (één klantgesprek, vijf soorten opvolging). Beide worden testscenario's in `TEST-PLAN.md`. Er wordt geen fictieve actuele voortgang voor deze klanten verzonnen.
