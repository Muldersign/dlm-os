# Gebruikersrollen en rechten

Laatst bijgewerkt: 26-11-2026

## 1. Team De Leo Media [V]

| Medewerker | Functie | Disciplines | Klanteigenaar |
|---|---|---|---|
| Serena De Leo | Founder | Management, sales | Overkoepelend |
| Arshed Al Sawad | Co-founder & dronepiloot | Management, administratie, drone/video | Overkoepelend |
| Rianne Schaper | Online marketeer | Projectmanagement, online marketing | Ja, eigen klanten |
| Remke Huisman | Online marketeer | Projectmanagement, online marketing | Ja, eigen klanten |
| Glenn Mulder | Webdesigner | Webdesign, websitebeheer | Ja, eigen klanten |
| Dean Vermaas | Advertising specialist | Advertising | Ja, eigen klanten |
| Isabel Redelaar | Grafisch vormgever | Vormgeving, branding | [O] |
| Julia Bolk | Content creator | Social, content, foto/video | [O] |
| Isa van der Laan | Content creator | Social, content, foto/video | [O] |

Medewerkers worden **niet** in code vastgelegd. Deze tabel is de startinhoud voor de import.

## 2. Rollen per klant [V]

| Klantrol | Aantal | Verantwoordelijkheid |
|---|---|---|
| Projectmanager (eigenaar) | precies 1 | Aanspreekpunt, klantkaart actueel, volgende klantupdate, ontvangt escalaties |
| Accountmanager | 0 of 1 | Commerciële relatie, verlengingen, kansen [P: standaard gelijk aan projectmanager] |
| Specialist per dienst | 0 of meer | Uitvoering van één dienst, eigen deel van de dienstbriefing |
| Vervanger | 0 of 1 | Neemt projectmanagerrol tijdelijk over bij afwezigheid |

Deze klantrollen worden in workflows gebruikt als **dynamische rollen** ("projectmanager van de klant", "verantwoordelijke webdesigner").

## 3. Systeemrollen [P]

Een medewerker heeft één of meer systeemrollen. Rollen zijn bundels van rechten en zijn instelbaar.

| Rol | Bedoeld voor |
|---|---|
| Superadmin | Technisch beheer, 1 à 2 personen |
| Management | Serena, Arshed |
| Projectmanager | Klanteigenaren |
| Accountmanager / Sales | Wie offertes maakt |
| Specialist (per discipline) | Web, developer, SEO, advertising, social, fotograaf, videograaf, vormgever |
| Administratie | Facturatie, contracten |
| Externe klant [T] | Klantportaal |

## 4. Rechtenmodel [P]

Een recht bestaat uit **actie** op **resource** binnen een **bereik**.

- Acties: bekijken, aanmaken, bewerken, verwijderen, goedkeuren, exporteren, delen-extern.
- Resources: modules (klant, project, werkitem, werklog, briefing, bestand, offerte, contract, financieel, medewerker, instellingen, automatisering, integratie) en gegevenstypen (financieel, vertrouwelijk HR, toegangsgegevens).
- Bereik: alles · klanten waar ik in het klantteam zit · eigen records.

### Standaardmatrix

| Onderdeel | Management | Projectmanager | Specialist | Administratie | Klant [T] |
|---|---|---|---|---|---|
| Alle klanten bekijken (operationeel) | Ja | Ja | Ja | Ja | Eigen, gedeeld |
| Klantkaart en briefing bewerken | Ja | Eigen klanten | Eigen dienstdeel | Nee | Nee |
| Werkitems aanmaken | Ja | Ja | Ja | Ja | Verzoek |
| Werklog vastleggen | Ja | Ja | Ja | Ja | Nee |
| Offertebedragen en scopeprijzen | Ja | Eigen klanten | Nee | Ja | Eigen offertes |
| Omzet, MRR, rendement | Ja | Instelbaar | Nee | Ja | Nee |
| Personeelskosten, HR-dossier | Ja | Nee | Nee | Nee | Nee |
| Toegangsgegevens (kluisverwijzing) openen | Ja | Klantteam | Klantteam, eigen dienst | Nee | Nee |
| Projectmanager van klant wijzigen | Ja | Nee | Nee | Nee | Nee |
| Instellingen, sjablonen, workflows | Ja (beheerder) | Nee | Nee | Nee | Nee |
| Auditlog inzien | Ja | Eigen klanten | Nee | Nee | Nee |

**Uitgangspunt [V]:** iedereen ziet operationele klantinformatie van alle klanten, zodat collega's elkaar kunnen vervangen. Afscherming geldt voor geld, HR, toegangsgegevens en instellingen.

**Server-side [V]:** elk recht wordt gecontroleerd in de server en, voor gevoelige tabellen, in de database. Een verborgen menu is geen beveiliging.

## 5. Afwezigheid [V]

Bij goedgekeurd verlof genereert het systeem een overdrachtsoverzicht: klanten als projectmanager, open werkitems, deadlines in de afwezigheidsperiode, toezeggingen, werkperiodes. Per onderdeel wordt een vervanger gekozen; standaard de vervanger van de klant. Na terugkeer gaat alles automatisch terug, met een samenvatting van wat er gebeurde.
