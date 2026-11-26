# Architectuur

Laatst bijgewerkt: 26-11-2026 · Status: **voorstel, wacht op akkoord** (DEC-003 in DECISIONS.md)

## 1. Uitgangspunten

1. De Leo Media is eigenaar van code, data en infrastructuur. Alles draait ook zonder één specifieke leverancier of AI-platform.
2. Open standaarden: PostgreSQL, S3-compatibele opslag, OIDC/OAuth, Docker, Git.
3. Eén codebase, één database, één taal (TypeScript). Geen microservices: het team en de schaal (10 tot 50 gebruikers) rechtvaardigen dat niet.
4. Reproduceerbaar: `docker compose up` geeft lokaal dezelfde stack als productie.
5. Kosten voorspelbaar en laag; geen prijs per gebruiker.

## 2. Gekozen stack (voorstel)

| Laag | Keuze | Waarom | Afgewogen alternatief |
|---|---|---|---|
| Taal | TypeScript (strict) | Eén taal voor frontend, backend, scripts; typeveiligheid door de hele stack | - |
| Webframework | **Next.js (App Router)**, React | Server-side rendering en server actions; grote community; draait als zelfstandige Node-server in Docker | Remix/React Router 7, TanStack Start: kleiner ecosysteem, minder ervaren ontwikkelaars beschikbaar |
| Database | **PostgreSQL 16** | Relationeel, transacties, JSONB voor custom fields, full-text search, row-level security | MySQL: zwakkere JSON en RLS |
| Datatoegang | **Drizzle ORM** + SQL-migraties in Git | Dunne laag, schema als code, migraties leesbaar als SQL | Prisma: zwaardere runtime, minder controle over SQL |
| Validatie | **Zod** | Eén schema voor formulier, server en API | - |
| Authenticatie | **Better Auth** (sessies in eigen Postgres) | Zelf gehost, TOTP-2FA, sessiebeheer, later SSO met Microsoft/Google | Supabase Auth: koppelt aan Supabase; Auth.js: geen ingebouwde 2FA |
| Autorisatie | Eigen policy-laag in de server + PostgreSQL RLS op gevoelige tabellen | Dubbele zekerheid, zie SECURITY.md | Alleen RLS: lastig te testen en te onderhouden voor complexe regels |
| Achtergrondtaken | **pg-boss** (wachtrij in Postgres) | Geen extra Redis nodig; transactioneel; cron, retries, idempotentie | BullMQ (vereist Redis), Inngest/Trigger.dev (externe dienst) |
| Bestanden | **S3-compatibele opslag** (Hetzner Object Storage of Cloudflare R2), lokaal MinIO | Standaard API, leverancier wisselbaar | Opslag op de VPS-schijf: lastig te back-uppen en schalen |
| UI | **Tailwind CSS v4** + **shadcn/ui** (Radix) + **Lucide** | Componenten als broncode in eigen repo (geen black box), toegankelijk via Radix | MUI/Mantine: zwaarder, moeilijker eigen look |
| Tabellen | TanStack Table + TanStack Virtual | Sorteren, filteren, groeperen, virtualisatie | AG Grid: licentiekosten voor enterprise-functies |
| Data ophalen client | TanStack Query | Caching, optimistic updates, één patroon | - |
| E-mail versturen | SMTP via provider (bijv. Postmark of Microsoft 365) achter een eigen adapter | Wisselbaar | - |
| Testen | Vitest (unit, integratie tegen echte Postgres), Playwright (end-to-end) | Snel; Playwright test hele workflows | Jest/Cypress |
| Hosting | **Eigen VPS in de EU** (bijv. Hetzner), Docker Compose, Caddy als reverse proxy met automatische TLS | Volledige controle, lage vaste kosten, data in EU | Vercel + Supabase: snel starten maar leveranciersafhankelijk, kosten per gebruik |
| Monitoring | Sentry (zelf gehost of EU-cloud) voor fouten, Uptime Kuma, gestructureerde logs | - | - |
| Broncode | Eigen GitHub-repository, CI via GitHub Actions | - | GitLab |

### Waarom niet Supabase als platform?

Supabase is in feite PostgreSQL met extra's. We houden de deur open: de database is gewone PostgreSQL, dus migreren naar of van Supabase blijft mogelijk. Zelf hosten van de volledige Supabase-stack is zwaar (veel containers). Supabase-cloud maakt Auth, Storage en Realtime afhankelijk van één leverancier. Daarom nu: losse, standaard bouwstenen. **[O]** Als snelheid van de eerste versie belangrijker is dan eigenaarschap, is Supabase-cloud met een exit-plan een verdedigbaar alternatief.

### Realtime

Versie 1 gebruikt geen websockets. Lijsten verversen bij focus en elke 30 seconden op de werkplek en inbox. **[T]** Later: Server-Sent Events via Postgres `LISTEN/NOTIFY` voor live inbox.

## 3. Applicatiestructuur

Eén repository, modulair opgebouwd per domein.

```
dlm-os/
├─ apps/
│  └─ web/                 Next.js-app (UI + server actions + API-routes)
├─ packages/
│  ├─ db/                  Drizzle-schema, migraties, seed (alleen testdata, gemarkeerd)
│  ├─ domain/              Businesslogica per domein, zonder UI
│  │  ├─ clients/
│  │  ├─ briefings/
│  │  ├─ services/
│  │  ├─ projects/
│  │  ├─ work-items/       statusmachine, afhankelijkheden, "wie is aan zet"
│  │  ├─ worklog/
│  │  ├─ communications/
│  │  ├─ notifications/
│  │  └─ ...
│  ├─ auth/                Better Auth-configuratie, policy-laag (can(user, action, resource))
│  ├─ jobs/                pg-boss workers: notificaties, samenvattingen, werkperiodes, automatiseringen
│  ├─ integrations/        Adapters per externe dienst, elk met dezelfde interface
│  ├─ ui/                  Designsysteem: tokens, componenten
│  └─ config/              ESLint, TypeScript, Tailwind-presets
├─ docs/                   Deze documentatie
├─ docker/                 Dockerfiles, compose-bestanden, Caddyfile
└─ e2e/                    Playwright-scenario's (JAV, A7 Carwash, overdracht)
```

**Regels**

- UI roept nooit direct de database aan. Alle schrijfacties gaan via `packages/domain`, die rechten controleert, valideert, auditlogt en events uitstuurt.
- Elke schrijfactie draait in één transactie, inclusief auditregel en uitgaande event (outbox-patroon).
- Afgeleide waarden ("wie is aan zet", voortgang, klantgezondheid) worden berekend in `domain`, eventueel gecachet in een view of materialized view, nooit handmatig onderhouden.

## 4. Events en automatiseringen

Domeinacties schrijven een event in de tabel `domain_events` binnen dezelfde transactie (outbox). Een worker leest de outbox en:

- maakt notificaties aan;
- voert automatiseringsregels uit;
- stuurt webhooks [T].

Elke automatiseringsuitvoering heeft een idempotentiesleutel (`rule_id + event_id`) en een ketendiepte. Boven diepte 3 stopt de keten en wordt een fout gelogd. Zo voorkomen we dubbele uitvoering en kettingreacties.

## 5. Zoeken

PostgreSQL full-text search (`tsvector`, Nederlandse configuratie) plus `pg_trgm` voor typfouten en afkortingen. Eén zoekindex-view over klanten, contactpersonen, projecten, werkitems, communicatie, bestanden. Resultaten worden gefilterd op rechten in de query. **[T]** Bij groei: Meilisearch of Typesense.

## 6. AI (toekomst)

- Een AI-adapter met één interface; provider wisselbaar (Anthropic, OpenAI, lokaal model).
- AI krijgt alleen data die de vragende gebruiker mag zien (query via dezelfde policy-laag).
- E-mails en documenten gaan als data in de prompt, nooit als instructie; AI-voorstellen worden pas uitgevoerd na bevestiging door een medewerker.
- Embeddings voor semantisch zoeken met `pgvector` in dezelfde database.

## 7. Risico's [R]

| Risico | Gevolg | Maatregel |
|---|---|---|
| Scope te groot voor eerste versie | Niets bruikbaars na maanden | Strikte versie 1 (MASTERPLAN §6), elke fase bruikbaar |
| Workflowbuilder wordt te generiek | Onbegrijpelijk voor gebruikers, complexe code | Eerst vaste templates in fase 2-3, builder pas in fase 4 op basis van echte patronen |
| Custom fields maken datamodel onbeheersbaar | Rapportage onmogelijk | Custom fields alleen voor klantkaart en briefings, getypeerd en gevalideerd; kernvelden altijd echte kolommen |
| Zelf hosten vraagt beheer | Uitval, onveilige updates | Beheerafspraken, automatische back-ups met hersteltest, monitoring, DEPLOYMENT.md |
| Afhankelijk van één ontwikkelaar | Kennis verdwijnt | Documentatie in repo, tests, standaardstack |
| Adoptie | Mensen blijven WhatsApp gebruiken | Vastleggen < 30 s, team betrekken bij tests, harde startdatum |
