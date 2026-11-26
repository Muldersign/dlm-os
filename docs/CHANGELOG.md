# Changelog

## 26-11-2026 (eind): klaar voor livegang

- Docker-opzet: `Dockerfile` (web en tools), `docker-compose.yml` met database, migraties, webapp, planner, Caddy (automatisch HTTPS) en dagelijkse back-up.
- Scripts: `pnpm user:create` (accounts met tijdelijk wachtwoord), `pnpm db:migrate:prod`, `pnpm scheduler` (herinneringen elke werkdag om 08:00).
- Beveiligingsheaders (X-Frame-Options, nosniff, Referrer-Policy, Permissions-Policy, HSTS via Caddy).
- Opgelost: `pnpm jobs:deadlines` werkte niet buiten Next.js (server-only).
- Getest op productie-images: migraties, account aanmaken, verplichte 2FA van begin tot eind, planner. Niet getest: PostgreSQL- en Caddy-container, back-upcontainer (zie DEPLOYMENT.md).

## 26-11-2026 (middag): eerste werkende versie

- Next.js 16-applicatie met PostgreSQL 16 en Drizzle. Twee migraties: datamodel versie 1 en integriteitsregels (geen cirkelafhankelijkheden, auditlog append-only).
- Better Auth met verplichte tweestapsverificatie, accounts alleen via beheerder.
- Schermen: Mijn werkplek, Inbox, Werk & verzoeken (zeven overzichten plus teamoverzicht voor management), werkitem-detail, Klanten, klantdossier met acht tabbladen, Vastleggen (werkitem, werklog, communicatie met opvolgingen), Werklog, Zoeken, Team, Beveiliging.
- Seed: 12 diensten, klantkaartvelden, startklaar-velden per dienst, testteam, testklanten JAV, A7 en KORST (geen echte voortgang).
- Tests: 27 unit- en integratietests, 4 end-to-end-scenario's. Alle groen.
- Tijdens testen gevonden en opgelost: dubbel opslaan van een klantkaartveld (blur plus klik), tijdveld dat 90 minuten weigerde, crash bij ongeldige klant-ID in de URL, te strenge inlogbeperking voor een gedeeld kantoor-IP, dubbele items op de werkplek, twee actieve menu-items tegelijk.
- Besluiten DEC-003 (genomen), DEC-014 t/m DEC-016 toegevoegd.

## 26-11-2026

- Fase 0 gestart. Documentatieset aangemaakt: MASTERPLAN, PRODUCT-REQUIREMENTS, ARCHITECTURE, DATABASE, DESIGN-SYSTEM, USER-ROLES, WORKFLOWS, SECURITY, INTEGRATIONS, ROADMAP, DECISIONS, TEST-PLAN, DEPLOYMENT.
- Besluiten DEC-001, DEC-002 en DEC-005 t/m DEC-009 vastgelegd; architectuur en hosting als voorstel (DEC-003, DEC-004).
- Team en rollen geïnventariseerd op basis van de teampagina en gesprek.
- Huisstijlwaarden (merkkleur #871247, Lufga) overgenomen uit het oude Lovable-project.
- Hoofdstuk 1 (klantkaart en verzoeken) uit het eerdere gesprek verwerkt in PRODUCT-REQUIREMENTS en WORKFLOWS.
