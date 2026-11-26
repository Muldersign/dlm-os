# De Leo Media OS

Intern bedrijfsplatform van De Leo Media. De klant staat centraal: elke medewerker ziet binnen enkele seconden wat er beloofd is, wat er gedaan is, wat er nog moet gebeuren en wie aan zet is.

**Status:** versie 1 in ontwikkeling (fase 1 t/m 3). Werkt lokaal en is getest; nog niet uitgerold. Zie `docs/ROADMAP.md`.

## Wat werkt nu

- Inloggen met verplichte tweestapsverificatie (TOTP + herstelcodes), sessies, rechten server-side.
- Mijn werkplek: te laat, wacht op mij (met direct accepteren), vandaag, deze week, ik wacht op, wacht op klant, mijn klanten.
- Klanten: overzicht met filters, aan zet, open en te laat werk, volgende deadline, laatste werk.
- Klantdossier: overzicht, klantkaart (eigen velden, bevestigd door klant, wijzigingshistorie), briefing en startklaar per dienst, werk, afspraken (meerwerk-signaal), communicatie, werklog, historie.
- Werkitems: taak, verzoek, overdracht, toezegging, met de volledige statusflow (accepteren, info vragen, andere deadline, afwijzen, opleveren, correcties, goedkeuren, blokkeren). Eén record, zichtbaar vanuit beide kanten.
- Overdracht wordt geweigerd als de dienst niet startklaar is, tenzij je bewust "toch overdragen" kiest.
- Vastleggen: werkitem, werklog met snelinvoer (`JAV · metadata aangepast · 25m`), klantbericht opsplitsen in meerdere opvolgingen.
- Inbox: actie vereist en ter info, gelezen en archiveren. Herinnering op de deadlinedag, escalatie naar de projectmanager na 1 werkdag.
- Zoeken (Ctrl K), sneltoetsen (`n` nieuw werkitem, `l` werklog, `g w` werkplek, `g k` klanten), mobiele onderbalk.

## Lokaal starten

Vereisten: Node 22, pnpm 10, PostgreSQL 16 met extensie `pg_trgm`.

```bash
pnpm install
```

```bash
cp .env.example .env.local
```

```bash
pnpm db:migrate
```

```bash
pnpm db:seed
```

```bash
pnpm dev
```

Inloggen met `voornaam@dlm-os.test` en het wachtwoord uit `SEED_PASSWORD` (standaard `dlm-ontwikkel-2026`). Dit zijn testaccounts; in productie maakt een beheerder echte accounts aan.

## Testen

```bash
pnpm test
```

Unit- en integratietests (tegen database `dlm_os_test`, zie `vitest.config.mts`).

```bash
pnpm build && pnpm start
```

```bash
pnpm e2e
```

End-to-end-scenario's (overdracht, A7 Carwash, rechten). Vereist een draaiende app met testdata en `REQUIRE_2FA=false`.

## Herinneringen en escalaties

```bash
pnpm jobs:deadlines
```

Draai dit elke werkdag om 08:00 (cron). Idempotent.

## Projectstructuur

```
src/
  domain/          Pure businessregels (statusflow, wie is aan zet, werkdagen, snelinvoer) + unit tests
  server/
    db/            Drizzle-schema en databaseverbinding
    auth/          Better Auth-configuratie
    services/      Alle lees- en schrijfacties: rechten, validatie, audit, meldingen
    policy.ts      Centrale rechtencontrole can()
    context.ts     Huidige medewerker uit sessie
  app/
    (app)/         Schermen + server actions
    login/, (setup)/
  components/      Designsysteem en gedeelde componenten
drizzle/           SQL-migraties
scripts/           Seed en achtergrondtaken
e2e/               Playwright-scenario's
docs/              Permanente projectdocumentatie
```

## Documentatie

De documenten in `docs/` vormen het permanente geheugen van het project. Begin bij [MASTERPLAN.md](docs/MASTERPLAN.md). Besluiten staan in [DECISIONS.md](docs/DECISIONS.md), wijzigingen in [CHANGELOG.md](docs/CHANGELOG.md).
