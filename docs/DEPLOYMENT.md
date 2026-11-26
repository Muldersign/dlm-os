# Deployment

Laatst bijgewerkt: 26-11-2026 · Status: voorstel, **niets is uitgerold** (wacht op DEC-003 en DEC-004)

## 1. Omgevingen

| Omgeving | Doel | Data | Adres [P] |
|---|---|---|---|
| Lokaal | Ontwikkelen | Testdata | `localhost` via Docker Compose |
| Staging | Testen en demo's met het team | Testdata | `staging.os.deleomedia.nl` |
| Productie | Dagelijks gebruik | Echte data | `os.deleomedia.nl` |

## 2. Lokaal

Vereisten: Docker, Node 22 LTS, pnpm.

```bash
pnpm install
docker compose up -d     # postgres, minio, mailpit
pnpm db:migrate
pnpm db:seed             # alleen testdata
pnpm dev
```

## 3. Productie-opzet [P]

```
Internet ──▶ Caddy (TLS, HTTP/2, security headers)
               └─▶ web (Next.js, 2 replicas)
                     ├─▶ PostgreSQL 16 (alleen intern netwerk)
                     ├─▶ worker (pg-boss jobs)
                     └─▶ object storage (extern, S3-compatibel)
pgBackRest ──▶ back-ups naar object storage bij tweede provider
Uptime Kuma + Sentry ──▶ meldingen bij uitval en fouten
```

Eén VPS (4 vCPU, 8 GB RAM) volstaat voor het team; staging op een kleinere VPS.

## 4. Releaseproces

1. Pull request → CI: lint, typecheck, unit- en integratietests, Playwright, axe.
2. Merge naar `main` → automatisch naar staging.
3. Controle op staging (checklist per release).
4. Productie: handmatige goedkeuring, buiten kantooruren of met korte melding. Migraties draaien vóór de nieuwe versie start en zijn achterwaarts compatibel (expand/contract).
5. Changelog bijgewerkt.

Terugdraaien: vorige container-image opnieuw starten; migraties zijn zo geschreven dat de vorige versie ermee kan werken.

## 5. Back-up en herstel

Zie SECURITY §8. Hersteltest elk kwartaal, resultaat hier vastleggen:

| Datum | Uitgevoerd door | Back-up van | Hersteltijd | Resultaat |
|---|---|---|---|---|
| - | - | - | - | Nog niet uitgevoerd |

## 6. Benodigd voor de start

- Akkoord DEC-003 en DEC-004.
- GitHub-repository `dlm-os` (privé).
- VPS-account en domein/DNS-toegang voor `os.deleomedia.nl` [A: domeinnaam].
- SMTP-gegevens voor meldingen.
- Afspraak wie de server beheert (updates, monitoring, hersteltests).
