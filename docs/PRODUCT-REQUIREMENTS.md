# Product requirements

Laatst bijgewerkt: 26-11-2026 · Labels: [V] vastgesteld · [P] voorstel · [A] aanname · [O] open · [T] toekomst

Dit document beschrijft **wat** het systeem moet doen. Het **hoe** staat in ARCHITECTURE.md en DATABASE.md.

## 1. Begrippen

Deze begrippen zijn bindend in code, database en interface.

| Begrip | Betekenis | Voorbeeld |
|---|---|---|
| Klant | Een organisatie waarvoor we werken. Eén permanent dossier, nooit dubbel. | JAV |
| Dienst | Iets wat aan een klant verkocht is, met type, looptijd en scope. | Google Ads beheer, maandelijks |
| Project | Afgebakend werk met begin, eind en oplevering. Hoort bij een dienst of is een losse opdracht. | SEO/GEO-optimalisatie JAV |
| Werkperiode | Eén periode (maand, kwartaal, jaar) van een doorlopende dienst. | Google Ads JAV, november 2026 |
| Aanvullende opdracht | Extra werk binnen een bestaande klant, binnen of buiten scope. | Nieuwe landingspagina |
| Werkitem | Eén ding dat iemand moet doen. Soorten: taak, subtaak, verzoek, overdracht, toezegging, klantverzoek. | "Metadata dienstenpagina's aanpassen" |
| Werklog | Vastlegging van daadwerkelijk uitgevoerd werk, eventueel met tijd. | JAV, metadata aangepast, 25 min |
| Afspraak | Iets wat met de klant is afgesproken, met bron en status (binnen/buiten scope, bevestigd). | "Rapportage elke eerste maandag" |
| Toezegging | Een afspraak die een actie van ons vraagt vóór een datum. Is een werkitem. | "Voor vrijdag nieuwe openingstijden online" |
| Communicatie-item | Een vastgelegd contactmoment of bericht. | Samenvatting WhatsApp met klant |

## 2. Eisen per module

### 2.1 Mijn werkplek

- [V] Toont: vandaag, deze week, deadlines, achterstallig, wacht op mij, ik wacht op, klanten die op mij wachten, nieuwe toewijzingen, goedkeuringen, geblokkeerd, actieve projecten, recente updates bij mijn klanten, eigen capaciteit, notificaties.
- [V] Configureerbaar per medewerker, met standaardindeling per rol en discipline.
- [V] Elk getal is klikbaar naar de onderliggende lijst.
- [P] Volgorde standaard: Achterstallig → Wacht op mij → Vandaag → Ik wacht op → Deze week. Actie gaat voor informatie.
- [P] Geen grafieken op de werkplek in versie 1. Alleen lijsten met acties.

### 2.2 CRM-overzicht

- [V] Kolommen: naam, logo, status, projectmanager, accountmanager, team, actieve diensten, open werk, eerstvolgende deadline, laatste klantcontact, laatste werk, volgende terugkoppeling, blokkades, klantgezondheid.
- [V] Lijst, tabel en kaarten. Zoeken en filteren op elk kolomveld. Opgeslagen weergaven.
- [P] Kolom **Aan zet**: naam van wie de oudste openstaande actie heeft (medewerker of "klant").
- [P] Klantgezondheid is geen score maar een set signalen met uitleg: achterstallig werk, geen update in X dagen, open blokkades, briefing onvolledig. Zie 2.20.

### 2.3 Klantkaart

- [V] Vier blokken: bedrijfsinformatie, marketinginformatie, huisstijl, interne informatie (velden zoals in de masteropdracht).
- [V] Eigen velden toe te voegen per blok.
- [V] Per wijziging: wie, wanneer, vorige waarde, bevestigd ja/nee.
- [V] Gegevens worden overal hergebruikt (projecten, briefings, AI), nooit gekopieerd.
- [P] Elk veld heeft een status **concept / bevestigd door klant**. Bevestigde velden tonen wie het bevestigde en wanneer.
- [P] Inline bewerken met autosave; conflict bij gelijktijdig bewerken toont beide waarden.

### 2.4 Briefings

- [V] Soorten: algemeen, strategisch, dienstspecifiek, project, campagne, shoot.
- [V] Configureerbare velden, volledigheidsindicator, verantwoordelijke per veld, nodig-voor-datum, geblokkeerde werkzaamheden.
- [V] Formele overdracht: briefing wordt gecontroleerd en overgedragen; daarna gaat elke wijziging als melding naar de specialist met een duidelijke diff.
- [V] Specialist vraagt aanvulling aan via een verzoek op het specifieke veld.
- [V] Versiebeheer en goedkeuring.
- [P] Een briefingveld kan verwijzen naar de klantkaart (bijv. "tone of voice") in plaats van een kopie te bevatten. Overschrijven per briefing is toegestaan en zichtbaar.

### 2.5 Diensten en projecten

- [V] Dienstsoorten: eenmalig, doorlopend, maand- en jaarabonnement, tijdelijke campagne, losse opdracht, onderhoud, strippenkaart, nacalculatie, meerwerk.
- [V] Een nieuwe opdracht maakt nooit een nieuw klantdossier.
- [V] Afgeronde projecten en beëindigde diensten blijven zichtbaar.
- [V] Projectvelden zoals in de masteropdracht, inclusief klantdeadline, interne deadline en interne controledatum.
- [V] Weergaven: lijst, tabel, kanban, kalender, gantt, tijdlijn, groeperen per fase of verantwoordelijke.
- [V] Uitvoeringsvoortgang los van marketingresultaten.
- [P] Voortgang = gewogen aandeel afgeronde werkitems (gewicht standaard 1, instelbaar) en behaalde mijlpalen. Formule staat zichtbaar bij de voortgangsbalk.
- [P] Waarschuwing als interne controledatum later ligt dan 1 werkdag vóór klantdeadline.

### 2.6 Werkitems (taken, verzoeken, overdrachten, toezeggingen)

- [V] Eén centraal model voor alle disciplines.
- [V] Statussen: concept, nog niet ingepland, ingepland, in uitvoering, wacht op collega, wacht op klant, interne controle, wacht op akkoord, correcties vereist, geblokkeerd, afgerond, geannuleerd.
- [V] Geblokkeerd vereist reden en verantwoordelijke voor de oplossing.
- [V] Geen circulaire afhankelijkheden; impact van vertraging zichtbaar.
- [V] Verzoek: aanvrager, ontvanger, klant, project, gewenst resultaat, reactiedatum, deadline, prioriteit, afhankelijkheden, status, opmerkingen, opleverbewijs.
- [V] Ontvanger kan: accepteren, info vragen, andere deadline voorstellen, uitvoeren, opleveren, gemotiveerd afwijzen.
- [V] Overzichten: collega's wachten op mij, ik wacht op collega's, klanten wachten op ons, wij wachten op klanten, open toezeggingen, achterstallig, geblokkeerd. Eén onderliggende registratie.
- [P] Naast de werkstatus heeft een verzoek een **reactiestatus**: nieuw, geaccepteerd, info gevraagd, andere deadline voorgesteld, afgewezen. Zo blijft de werkstatuslijst gelijk voor alle soorten werkitems.
- [P] Verplicht bij aanmaken: titel, verantwoordelijke, deadline (bij verzoek ook: klant of "intern"). Al het andere optioneel.
- [P] Reactie verwacht binnen 1 werkdag; 1 werkdag na deadline gaat een signaal naar de projectmanager van de klant (bij intern: management). Termijnen instelbaar.
- [P] Opleverbewijs: link, bestand, screenshot of tekst. Verplicht bij opleveren van een overdracht.

### 2.7 Werklogboek

- [V] Verplicht: klant, omschrijving. Optioneel: dienst, project, werkitem, tijd, bijlage, screenshot, link, resultaat, factureerbaar, meerwerk, zichtbaar voor klant.
- [V] Automatisch: medewerker, uitvoerdatum (standaard vandaag), registratiedatum.
- [V] Verschijnt in klant, project, dienst, rapportages. Geen dubbele uren.
- [P] Snelinvoer als één regel: `JAV · metadata dienstenpagina's aangepast · 25m`. Het systeem herkent klant (op naam of afkorting) en tijd, de medewerker bevestigt.
- [P] Een werkitem afronden vraagt optioneel "tijd besteed?" en maakt dan één werklog. Uren worden alleen in werklog opgeslagen (enige bron).

### 2.8 Communicatietijdlijn

- [V] Soorten: e-mail, telefoon, meeting, WhatsApp-samenvatting, klantfeedback, interne notitie, besluit, toezegging, wijzigingsverzoek.
- [V] Onderscheid opmerking versus actie; aanvullingen van klanten verdwijnen niet.
- [V] Omzetten naar: taak, intern verzoek, klantverzoek, toezegging, aanvullende opdracht, wijzigingsverzoek, commerciële kans. Bron blijft gekoppeld.
- [V] Eén bericht kan in meerdere acties worden opgesplitst, elk met eigen verantwoordelijke.
- [V] Intern versus extern zichtbaar.
- [P] Een communicatie-item heeft een **verwerkingsstatus**: onverwerkt, verwerkt, geen actie nodig. "Onverwerkt ouder dan 24 uur" verschijnt bij de projectmanager.

### 2.9 Inbox en notificaties

- [V] Meldingen voor alle genoemde gebeurtenissen, met deeplink. Actie versus informatie. Gelezen, archiveren, uitstellen, dagelijkse samenvatting.
- [P] Standaard: alleen actiemeldingen direct, informatieve meldingen gebundeld in de samenvatting van 08:00. Per soort instelbaar door de medewerker.
- [P] Geen melding naar jezelf over je eigen handeling.

### 2.10 Dienstencatalogus en workflowbuilder

- [V] Diensttemplates met alle velden uit de masteropdracht, met versiebeheer. Templatewijziging verandert bestaande projecten niet ongemerkt.
- [V] Workflow: fasen, taken, subtaken, checklists, verplichte info, dynamische rollen, afhankelijkheden, doorlooptijden, controles, klantakkoord, triggers, vervolgacties, escalaties, oplevercriteria. Afwijken per project mogelijk.
- [P] Bij een nieuwe templateversie kan een beheerder per lopend project kiezen: houden of bijwerken, met een voorbeeld van de verschillen.

### 2.11 Werkperiodes

- [V] Per maand, kwartaal of jaar met terugkerende taken, extra werk, verantwoordelijke, deadlines, voortgang, werklog, uren, rapportage, klantupdate.
- [V] Automatisch genereren, idempotent. Bij pauze of beëindiging stoppen toekomstige periodes gecontroleerd. Historie blijft.
- [P] Periodes worden 7 dagen vóór start aangemaakt zodat de planning zichtbaar is.

### 2.12 Planning en capaciteit

- [V] Persoonlijk, team, project, klant, discipline, content, shoots, afwezigheid. Deadline los van ingeplande tijd. Capaciteit op basis van contracturen, werkdagen, rooster, verlof, intern werk, gepland werk, buffer. Overbelasting en onhaalbare deadlines signaleren. Drag-and-drop.
- [P] Buffer standaard 15% van contracturen, instelbaar per medewerker.

### 2.13 Disciplines

Zie masteropdracht §20 t/m §25. Alle discipline-eisen zijn [V] als **richting**, de exacte velden worden in fase 6 per discipline met de betreffende specialist vastgesteld.

- [P] Websiteregister is een zelfstandig register (ook websites zonder actieve dienst), gekoppeld aan de klant.
- [P] Paginaregister SEO hangt aan een website uit het websiteregister, niet aan een project. Projecten verwijzen naar pagina's. Zo blijft het register na het project bestaan.
- [P] Advertentiebudgetwijziging is een goedkeuringsobject (zie 2.16), nooit een vrij veld.

### 2.14 Sales, offertes, contracten

- [V] Pipeline, offerte met alle velden uit de masteropdracht, akkoordflow met 8 stappen.
- [V] Kans duidelijk gescheiden van verkochte dienst.
- [V] Verlengingen, prijswijzigingen, opzegtermijnen.

### 2.15 Financieel, uren, meerwerk

- [V] Geoffreerd, gecontracteerd, gefactureerd en betaald gescheiden. Geen fictieve gegevens.
- [V] Uren via werkitems, werklog, handmatig, timer, achteraf; geen dubbele registratie.
- [V] Meerwerkflow in 8 stappen.
- [O] Boekhoudpakket: SnelStart. Welke richting de koppeling gaat staat open (zie DECISIONS).

### 2.16 Goedkeuringen

- [V] Goedkeuring hoort bij één specifieke versie. Nieuwe versie = nieuwe goedkeuring nodig.
- [V] Intern, extern, feedback, correctie, afwijzing, definitief akkoord, historie.

### 2.17 Onboarding en toegangen

- [V] Checklist per dienst met de velden uit de masteropdracht, handleidingen met deeplinks, klant meldt "gedaan", medewerker controleert, offboarding.
- [V] Nooit wachtwoorden of tokens als platte tekst.
- [P] Klant meldt "gedaan" via een unieke link zonder account (tot het klantportaal er is).

### 2.18 Bestanden

- [V] Bibliotheek per klant met de velden uit de masteropdracht. Concept versus definitief. Geen duplicatie. Externe opslag mogelijk.
- [A] Grote media (video) blijven op Google Drive; DLM OS slaat een verwijzing op.

### 2.19 Klantupdates en rapportages

- [V] Concept uit afgerond werk, werklog, projecten, planning, resultaten, open vragen. Medewerker controleert. Verzonden versie in tijdlijn.
- [V] Bron, periode en laatste synchronisatie bij externe data. Niets verzinnen.

### 2.20 Managementinformatie

- [V] Indicatoren uit de masteropdracht, doorklikbaar, uitlegbare berekening, geen surveillance.
- [P] Elke indicator heeft een ⓘ met formule en de lijst die erachter zit.
- [P] Geen ranglijsten van medewerkers. Capaciteit wordt getoond als belasting, niet als productiviteit.

### 2.21 Klantportaal, AI, integraties, automatiseringen

[T] Architectuur houdt rekening met deze modules (zie ARCHITECTURE, SECURITY, INTEGRATIONS). Functionele eisen zoals in de masteropdracht §37 t/m §40.

## 3. Niet-functionele eisen

| Eis | Doel |
|---|---|
| Taal | Nederlands, je/jij, geen em dashes, Nederlandse datum- en valutaformaten, Europe/Amsterdam |
| Toegankelijkheid | WCAG 2.2 AA |
| Apparaten | Desktop-first, volledig bruikbaar op tablet en mobiel |
| Performance [P] | Pagina interactief < 1,5 s op kantoorverbinding; zoekresultaten < 300 ms; lijsten tot 10.000 rijen gevirtualiseerd |
| Beschikbaarheid [P] | 99,5% tijdens kantooruren; geplande updates buiten kantooruren |
| Gegevensverlies [P] | Maximaal 15 minuten (RPO), herstel binnen 4 uur (RTO) |
| Gelijktijdigheid | Optimistic locking op bewerkbare records; geen stil overschrijven |
