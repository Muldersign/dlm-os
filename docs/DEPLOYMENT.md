# Deployment

Laatst bijgewerkt: 26-11-2026

DLM OS draait als een set Docker-containers op één server: database, webapp, planner (herinneringen), Caddy (HTTPS) en back-ups. Alles staat in `docker-compose.yml`.

## Wat is getest (26-11-2026)

| Onderdeel | Getest | Hoe |
|---|---|---|
| Docker-images bouwen (web en tools) | Ja | `docker build`, beide targets |
| Migraties in container | Ja | Op lege database |
| Account aanmaken in container | Ja | `pnpm user:create` |
| Webapp-container, beveiligingsheaders, healthcheck | Ja | HTTP-controle |
| Verplichte 2FA op productie-image | Ja | Browser: doorsturen, instellen, foute code geweigerd, juiste code werkt |
| Planner-container | Ja | Start en draait een ronde |
| PostgreSQL- en Caddy-container, HTTPS-certificaat | **Nee** | Standaardimages; in de bouwomgeving niet op te halen. Wordt getest bij de eerste installatie. |
| Back-upcontainer | **Nee** | Script geschreven, nog niet in werking gezien |
| Herstellen van een back-up | **Nee** | Eerste hersteltest na livegang inplannen (§5) |

## 1. Wat je nodig hebt

| Wat | Advies | Kosten (indicatie) |
|---|---|---|
| Server | Hetzner Cloud CX22 of CX32 (2 tot 4 vCPU, 4 tot 8 GB), locatie Falkenstein of Nürnberg, Ubuntu 24.04 | € 5 tot € 10 per maand |
| Domein | Subdomein, bijvoorbeeld `os.deleomedia.nl` | Bestaand domein |
| Back-up buiten de server | Hetzner Storage Box BX11 of andere opslag bij een tweede partij | ca. € 4 per maand |

Een server van € 5 per maand is voor 9 gebruikers ruim voldoende. De eerdere schatting van € 20 tot € 60 per maand ging uit van een aparte testserver en extra opslag.

## 2. Eerste installatie (ongeveer 30 minuten)

**a. Server aanmaken** bij Hetzner Cloud: Ubuntu 24.04, je SSH-sleutel toevoegen, firewall met alleen poort 22, 80 en 443 open.

**b. DNS:** maak bij je domeinbeheerder een A-record `os` naar het IP-adres van de server.

**c. Docker installeren** (op de server, als root):

```bash
curl -fsSL https://get.docker.com | sh
```

**d. Code ophalen:**

```bash
git clone https://github.com/Muldersign/dlm-os.git /opt/dlm-os
```

Voor een privérepository is een deploy key of persoonlijk toegangstoken nodig (GitHub, Settings, Deploy keys, alleen lezen).

**e. Instellingen:**

```bash
cd /opt/dlm-os && cp deploy/.env.production.example .env
```

```bash
nano .env
```

Vul `DOMAIN` in en maak twee geheimen met `openssl rand -hex 32` voor `POSTGRES_PASSWORD` en `BETTER_AUTH_SECRET`. Bewaar ze ook in de wachtwoordkluis.

**f. Starten:**

```bash
docker compose up -d --build
```

De eerste keer duurt dit enkele minuten. Caddy haalt automatisch een HTTPS-certificaat op zodra de DNS klopt.

**g. Basisinstellingen laden** (diensten en velden, geen testdata):

```bash
docker compose run --rm migrate pnpm db:seed:config
```

**h. Accounts aanmaken**, per medewerker:

```bash
docker compose run --rm migrate pnpm user:create --email serena@deleomedia.nl --name "Serena De Leo" --functie "Founder" --rollen beheerder,management
```

Het commando toont een tijdelijk wachtwoord. Geef dat persoonlijk door. Bij de eerste keer inloggen stelt iedereen verplicht tweestapsverificatie in. Rollen: `beheerder`, `management`, `medewerker`.

**i. Controleren:** open `https://os.deleomedia.nl`, log in, stel 2FA in.

## 3. Updates uitrollen

```bash
cd /opt/dlm-os && git pull && docker compose up -d --build
```

Migraties draaien automatisch vóór de nieuwe versie start. Terugdraaien: `git checkout <vorige commit>` en hetzelfde commando.

## 4. Beheer

| Wat | Commando |
|---|---|
| Status | `docker compose ps` |
| Logboek webapp | `docker compose logs -f web` |
| Logboek planner | `docker compose logs -f scheduler` |
| Herinneringen nu draaien | `docker compose run --rm migrate pnpm jobs:deadlines` |
| Database openen | `docker compose exec db psql -U dlm dlm_os` |

Account deactiveren (uit dienst): voorlopig via de database, `update employees set is_active = false where name = '...';`. Een beheerscherm volgt.

## 5. Back-up en herstel

De container `backup` maakt elke nacht om 02:30 een volledige dump in `/opt/dlm-os/backups` en bewaart 14 dagen.

**Een back-up op dezelfde server beschermt niet tegen verlies van de server.** Kopieer daarom dagelijks naar een tweede locatie, bijvoorbeeld een Hetzner Storage Box:

```bash
crontab -e
```

```
0 4 * * * rsync -a /opt/dlm-os/backups/ u123456@u123456.your-storagebox.de:dlm-os-backups/
```

**Herstellen** (test dit elk kwartaal op een aparte server):

```bash
docker compose exec -T db pg_restore -U dlm -d dlm_os --clean --if-exists < backups/dlm_os-JJJJMMDD-0230.dump
```

| Datum | Uitgevoerd door | Back-up van | Hersteltijd | Resultaat |
|---|---|---|---|---|
| - | - | - | - | Nog niet uitgevoerd |

## 6. Nog niet aanwezig

- Dagelijkse samenvattingsmail (vereist SMTP-gegevens, Q11).
- Automatische tests en uitrol via GitHub Actions.
- Aparte testomgeving (staging).
- Foutmonitoring (Sentry) en uptime-bewaking.
- Beheerscherm voor accounts.
