# Besluiten

Laatst bijgewerkt: 26-11-2026

Formaat: ID · datum · status (genomen / voorstel / open) · besluit · reden · gevolgen. Een genomen besluit wordt niet gewijzigd; een nieuw besluit vervangt het en verwijst ernaar.

## Genomen

**DEC-001 · 26-11-2026 · genomen**
De Leo Media OS wordt volledig vanaf nul gebouwd. Het Lovable-project wordt niet technisch hergebruikt.
*Reden:* opdrachtgever. *Gevolg:* oude project dient alleen als bron voor inzichten en huisstijl; data wordt via import overgezet.

**DEC-002 · 26-11-2026 · genomen**
Versie 1 = klantomgeving + interne verzoeken en overdrachten (fase 1 t/m 3). Sales, financieel, klantportaal, integraties en AI komen later.
*Reden:* grootste pijnpunt is onduidelijkheid over wie aan zet is; klanten werken niet mee in het systeem.

**DEC-005 · 26-11-2026 · genomen**
Iedere klant heeft precies één projectmanager (eigenaar). Iedereen kan eigenaar zijn van eigen klanten. Serena en Arshed sturen overkoepelend.

**DEC-006 · 26-11-2026 · genomen**
Iedereen mag iedereen een verzoek sturen. De projectmanager van de klant leest altijd mee.

**DEC-007 · 26-11-2026 · genomen**
Herinnering op de deadlinedag; 1 werkdag na de deadline gaat een signaal naar de projectmanager van de klant.

**DEC-008 · 26-11-2026 · genomen**
Een dienst is startklaar als de inhoud van de geaccordeerde offerte en de benodigde toegangen (hosting e.d.) zijn vastgelegd.

**DEC-009 · 26-11-2026 · genomen**
Trello wordt niet meer gebruikt. Het huidige werkoverzicht (spreadsheetachtig) wordt bij livegang van versie 1 vervangen. Boekhouding: SnelStart.

**DEC-003 · 26-11-2026 · genomen (gedelegeerd)**
Architectuur zoals ARCHITECTURE.md: TypeScript, Next.js 16, PostgreSQL 16, Drizzle, Better Auth, Tailwind. De opdrachtgever gaf opdracht om te bouwen; de stack is daarmee gekozen. Hosting (DEC-004) blijft apart ter beslissing.

**DEC-014 · 26-11-2026 · genomen**
Afwijkingen van ARCHITECTURE.md voor versie 1, bewust klein gehouden:
- Eén Next.js-pakket met mappen `domain/`, `server/`, `app/` in plaats van een monorepo. Splitsen kan later zonder herschrijven.
- Eigen basiscomponenten (`components/ui.tsx`) met Tailwind-tokens in plaats van de shadcn-CLI. Zelfde principe: broncode in eigen repo.
- Nog geen pg-boss: herinneringen en escalaties draaien via `pnpm jobs:deadlines` (cron). Idempotent via `dedupe_key`.
- Nog geen PostgreSQL RLS. Rechten worden server-side afgedwongen in `policy.ts` en de services; RLS volgt bij financiële en HR-tabellen (fase 7).
- Velden van klantkaart, dienstbriefing en startklaar zijn één configureerbare tabel `field_definitions` (scope klantkaart, startklaar, dienst). Briefingversies en goedkeuring volgen in fase 4.

**DEC-015 · 26-11-2026 · genomen**
Inlogbeperking per IP: 30 pogingen per 15 minuten (instelbaar). 5 was te streng: het hele kantoor deelt één IP-adres en zou elkaar buitensluiten. Beperking per account volgt.

**DEC-016 · 26-11-2026 · genomen**
"Wacht op mij" toont alleen werk waar een collega op een reactie of beslissing van jou wacht. Geaccepteerd werk in uitvoering staat in de planning (vandaag, deze week, later). Zo staat niets dubbel op de werkplek.

## Voorstellen (wachten op akkoord)

**DEC-004 · voorstel · hosting**
Eigen VPS bij een EU-provider (bijv. Hetzner, indicatie € 20 tot € 60 per maand voor productie + staging) met object storage en back-ups bij een tweede provider.
*Vraagt akkoord omdat:* externe kosten en beheerverantwoordelijkheid.

**DEC-010 · voorstel · één werkitemmodel**
Taken, subtaken, verzoeken, overdrachten, toezeggingen en klantverzoeken zijn één tabel `work_items` met een `kind`. Verzoeken hebben een aparte reactiestatus naast de werkstatus. "Wie is aan zet" wordt berekend.
*Reden:* één registratie, meerdere perspectieven; geen dubbele taken.

**DEC-011 · voorstel · uren alleen in werklog**
Bestede tijd wordt uitsluitend in `work_logs` opgeslagen. Timer en "werkitem afronden" maken een werklogregel aan.
*Reden:* voorkomt dubbele urenregistratie.

**DEC-012 · voorstel · wachtwoorden in externe kluis**
DLM OS slaat geen klantwachtwoorden op, alleen verwijzingen naar een teamkluis.

**DEC-013 · voorstel · disciplines als weergave**
Discipline-werkruimtes zijn gefilterde weergaven op het gemeenschappelijke model plus discipline-registers, geen losse systemen.

## Open beslissingen en vragen

Gebundeld per onderwerp. Hoe eerder beantwoord, hoe beter fase 1 kan starten.

**Organisatie en werkwijze**

- Q1 · Kunnen Isabel, Julia en Isa ook projectmanager van klanten zijn, of alleen specialist?
- Q2 · Wie is vervanger van wie bij afwezigheid?
- Q3 · Hoe loopt content nu: wie bedenkt, wie maakt, wie keurt intern goed, wie stuurt naar de klant?
- Q4 · Wie heeft de rol accountmanager: altijd Serena, of de projectmanager zelf?
- Q5 · Werken medewerkers met vaste contracturen en werkdagen? (nodig voor capaciteit in fase 5)
- Q6 · Hoe vaak krijgen klanten nu een update, en is dat per klant afgesproken?

**Bestaande informatie**

- Q7 · Kun je het huidige werkoverzicht (de "soort Excel") delen? Dan maak ik het importplan.
- Q8 · Ongeveer hoeveel actieve klanten, en hoeveel diensten per klant gemiddeld?
- Q9 · Zijn er standaardofferteteksten of een dienstenlijst met prijzen? Basis voor de dienstencatalogus.

**Techniek en kosten**

- Q10 · Akkoord op DEC-004 (eigen VPS bij een EU-provider)? Nodig voordat versie 1 live kan.
- Q11 · Gebruiken jullie Microsoft 365 of Google Workspace voor mail en agenda?
- Q12 · Welke wachtwoordkluis gebruiken jullie (of willen jullie)?
- Q13 · Beantwoord: Claude bouwt. Open: wie beheert straks de server (updates, back-ups, hersteltest)?
- Q14 · Lufga-licentie: mag het lettertype in een webapplicatie gebruikt worden?
- Q15 · Op welke GitHub-account of organisatie komt de repository `dlm-os`?

**Beleid**

- Q16 · Bewaartermijnen voor communicatie, auditlog en gegevens van oud-klanten.
