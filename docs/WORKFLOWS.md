# Workflows en scenario's

Laatst bijgewerkt: 26-11-2026

## 1. Dagelijkse werkdag (iedere medewerker) [P]

1. **08:00** dagelijkse samenvattingsmail: achterstallig, wacht op mij, vandaag, nieuwe toewijzingen.
2. **Start** in Mijn werkplek. Eerst "Wacht op mij": elk nieuw verzoek krijgt een reactie (accepteren, info vragen, andere deadline, afwijzen).
3. **Werken** vanuit "Vandaag". Status gaat naar *in uitvoering* bij openen van de timer of handmatig.
4. **Klantcontact gehad?** Knop **Vastleggen → Communicatie**. Plak het bericht, kies klant, splits in acties.
5. **Klaar met iets?** Werkitem afronden of opleveren; optioneel tijd invullen. Of los werk vastleggen in het werklogboek.
6. **Einde dag** het systeem toont werkitems met deadline vandaag die nog open staan: afronden, verplaatsen (met reden) of blokkade melden.

## 2. Interne overdracht (hoogste prioriteit) [V]

Voorbeeld: Rianne heeft een klantgesprek gevoerd en draagt de website over aan Glenn.

```
Rianne (projectmanager)                     Glenn (specialist)
───────────────────────                     ──────────────────
1. vult klantkaart en dienstbriefing in
2. ziet volledigheid: 9/11 verplicht
   ontbrekend: hostingtoegang, logo
   → kan overdragen met open punten,
     open punten worden verzoeken aan
     Rianne zelf (of klant)
3. "Overdragen aan Glenn"
   gewenste startdatum, deadline,
   gewenst resultaat
                                            4. melding "Nieuwe overdracht"
                                               ziet: klant, afspraken, scope uit
                                               offerte, briefing, ontbrekende info,
                                               deadline
                                            5a. Accepteert, geeft verwachte
                                                opleverdatum
                                            5b. Of: vraagt info op een veld
                                                → verzoek terug aan Rianne
                                            5c. Of: stelt andere deadline voor
6. ziet: ontvangen ✓ geaccepteerd ✓
   verwacht klaar: 12 dec
   open infoverzoek: 1
7. levert info aan op het veld;
   Glenn krijgt melding met wijziging
                                            8. werkt, legt werk vast in werklog
                                               voortgang wordt berekend
                                            9. "Opleveren voor interne controle"
                                               met preview-link (opleverbewijs)
10. controleert tegen afspraken
    akkoord → klantakkoord aanvragen
    of correcties → terug naar Glenn
11. klantakkoord vastgelegd
    (op specifieke versie)
                                            12. livegang, opleverchecklist
                                                nazorg en facturatieverzoek
                                                worden aangemaakt
```

**Statusflow van een verzoek of overdracht**

| Reactiestatus | Werkstatus | Wie is aan zet | Zichtbaar als |
|---|---|---|---|
| Nieuw | Nog niet ingepland | Ontvanger | Glenn: wacht op mij · Rianne: ik wacht op |
| Info gevraagd | Wacht op collega | Aanvrager | Rianne: wacht op mij · Glenn: ik wacht op |
| Andere deadline voorgesteld | Nog niet ingepland | Aanvrager | Rianne: wacht op mij |
| Geaccepteerd | Ingepland / in uitvoering | Ontvanger | Glenn: mijn werk |
| Geaccepteerd | Interne controle | Aanvrager | Rianne: wacht op mij |
| Geaccepteerd | Correcties vereist | Ontvanger | Glenn: wacht op mij |
| Geaccepteerd | Afgerond | Niemand | Historie |
| Afgewezen (met reden) | Geannuleerd | Aanvrager beslist | Rianne: wacht op mij |

"Wie is aan zet" wordt afgeleid uit deze combinatie. Het wordt niet apart opgeslagen.

## 3. Klantgesprek met meerdere opvolgacties (scenario A7 Carwash) [V]

Na een gesprek registreert de projectmanager één communicatie-item "Evaluatiegesprek A7 Carwash" en splitst dit op:

| Onderwerp uit gesprek | Wordt | Verantwoordelijke | Toelichting |
|---|---|---|---|
| Nieuwe actie op de website | Werkitem (taak) | Webdesigner | Binnen scope onderhoud? Zo niet: meerwerk |
| Gewijzigde openingstijden | Werkitem (taak) + klantkaartwijziging | Webdesigner | Openingstijden op klantkaart bijgewerkt; website en Google Business Profile volgen |
| Mogelijk hoger advertentiebudget | Commerciële kans + intern verzoek | Accountmanager, advertising | Budgetwijziging pas na akkoord (goedkeuringsobject) |
| Nieuwe fotografie | Aanvullende opdracht (concept) | Projectmanager → foto/video | Offerte of binnen bestaand pakket |
| Volgende evaluatie | Toezegging met datum | Projectmanager | Verschijnt bij "volgende terugkoppeling" in CRM |

Alle vijf houden een verwijzing naar het gespreksverslag. Vanuit het gespreksverslag zie je de status van elke opvolging; het verslag is pas "verwerkt" als alle onderwerpen een opvolging hebben of als "geen actie" zijn gemarkeerd.

## 4. Klant met diensten in verschillende fases (scenario JAV) [V]

Bij het openen van JAV toont het Overzicht drie dienstblokken naast elkaar:

| Dienst | Soort | Levensfase | Wat je ziet |
|---|---|---|---|
| Website | Eenmalig project | Opgeleverd | Historische briefing (alleen-lezen versie), technische gegevens uit websiteregister, opleverhistorie, eventueel onderhoudscontract |
| Google Ads | Doorlopend, maandelijks | Actief | Huidige werkperiode met terugkerende taken, verantwoordelijke, campagnes, optimalisatielogboek, laatste rapportage, volgende klantupdate |
| SEO/GEO | Eenmalig project + monitoring | Nieuw | Projectbriefing en volledigheid, nulmeting, fasen, werkitems, paginaregister, open verzoeken, resultaten (alleen echte meetdata) |

**Doorwerking zonder dubbele registratie.** De SEO-specialist rondt het werkitem "Metadata dienstenpagina's" af en vult 25 minuten in. Dat ene feit verschijnt in:

1. Het werkitem (status afgerond, opleverbewijs).
2. Het project (voortgang herberekend).
3. De klantomgeving (Overzicht → recent werk).
4. Het werklogboek (één regel, met tijd).
5. Het dashboard van de projectmanager (recente updates bij mijn klanten).
6. Afhankelijke werkitems (bijvoorbeeld "Interne controle metadata" wordt vrijgegeven).
7. Het paginaregister (pagina's die aan het werkitem gekoppeld zijn krijgen status geoptimaliseerd).
8. De conceptklantupdate (als de werklogregel als zichtbaar voor klant is gemarkeerd).

Er wordt geen actuele voortgang voor JAV verzonnen. In de testomgeving gebruiken we een gemarkeerde testklant "JAV (test)".

## 5. Doorlopende dienst: werkperiode [V]

```
Dienst actief ──▶ 7 dagen voor start: periode aangemaakt (status gepland)
                  terugkerende taken uit template, verantwoordelijke uit klantteam
              ──▶ start: status in uitvoering
              ──▶ taken + extra werk + werklog
              ──▶ rapportage en klantupdate (taken in de periode)
              ──▶ alle verplichte taken af: periode afgerond
Dienst gepauzeerd/beëindigd ──▶ toekomstige periodes geannuleerd (met log),
                                lopende periode loopt af of wordt handmatig gesloten
```

Generatie is idempotent: unieke sleutel (dienst, periodestart). Twee keer draaien maakt geen tweede periode.

## 6. Offerte naar uitvoering [V, fase 7]

1. Offerte akkoord (versie vastgelegd).
2. Klant bestaat? Zo nee: klant aanmaken, eerst controle op dubbelen (KvK, domein, naam).
3. Per offerteregel een dienst, met verwijzing naar de regel.
4. Per dienst project of werkperiodes uit de diensttemplate (vaste versie).
5. Briefings aangemaakt, vooraf gevuld met wat uit de offerte bekend is.
6. Onboardingchecklist per dienst.
7. Verantwoordelijken uit standaardteam of handmatig.
8. Facturatieverzoeken klaargezet volgens facturatiemoment.

## 7. Meerwerk [V, fase 7]

Verzoek klant → vastleggen als communicatie → omzetten naar *aanvullende opdracht* → scopecontrole tegen afspraken van de dienst (binnen / buiten) → bij buiten: ureninschatting en prijs → akkoord klant (goedkeuringsobject) → werkitems → na uitvoering facturatieverzoek. Managementoverzicht toont uren buiten scope per klant en per maand.

## 8. Vakantie-overdracht [V, fase 5]

Verlof aangevraagd → overdrachtsoverzicht gegenereerd → per onderdeel vervanger → vervanger accepteert → tijdens afwezigheid zien collega's "vervangen door" → na terugkeer: alles terug + samenvatting.
