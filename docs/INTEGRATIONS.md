# Integraties

Laatst bijgewerkt: 26-11-2026

**Status van alle integraties: geen enkele is gebouwd.** Deze lijst beschrijft de architectuur en de planning. Een koppeling heet pas "werkend" als hij in productie getest is.

## 1. Architectuur

Elke integratie is een adapter in `packages/integrations/<provider>` met dezelfde opbouw:

| Onderdeel | Inhoud |
|---|---|
| `connect` | OAuth-flow of API-sleutel; tokens versleuteld opgeslagen (SECURITY §3) |
| `status` | verbonden, verlopen, fout, uitgeschakeld; laatste succesvolle synchronisatie |
| `sync` | job in pg-boss, incrementeel waar mogelijk, met cursor |
| `rateLimit` | per provider ingesteld; bij 429 exponentieel terugvallen |
| `retry` | maximaal 5 pogingen, daarna fout in `sync_logs` en melding aan beheerder |
| `mapping` | externe ID's opgeslagen naast interne records; unieke constraint voorkomt dubbelen |

Externe data wordt altijd getoond met **bron, meetperiode en laatste synchronisatie**. Ontbreekt data, dan staat er "geen data beschikbaar", nooit een geschatte waarde.

Uitgaand: webhooks per domeinevent [T], ondertekend met HMAC, zodat Make, Zapier of n8n kunnen aansluiten. Inkomend: een REST-API met persoonlijke API-sleutels per integratie-account [T].

## 2. Planning per integratie

| Integratie | Doel | Fase | Status |
|---|---|---|---|
| SMTP (Microsoft 365 of transactionele provider) | Meldingen, dagelijkse samenvatting | 1 | Gepland |
| Google Drive | Verwijzing naar klantmap; later bestanden tonen | 2 (link), 9 (koppeling) | Gepland |
| Outlook / Microsoft 365 | Mail doorsturen naar klantdossier, later mailbox koppelen | 8 | [O] Microsoft 365 of Google Workspace als hoofdomgeving? |
| Gmail | Idem, als jullie Google Workspace gebruiken | 8 | [O] |
| Google Calendar / Outlook Calendar | Deadlines en shoots in agenda, beschikbaarheid | 5 | Gepland |
| SnelStart | Facturatieverzoeken doorzetten, betaalstatus terug | 7 | [O] richting en API-toegang SnelStart |
| Externe wachtwoordkluis | Verwijzing en status per toegang | 4 | [O] welke kluis |
| Google Search Console | Klikken, vertoningen, posities per pagina | 9 | Gepland |
| Google Analytics 4 | Sessies, conversies | 9 | Gepland |
| Google Ads | Kosten, conversies, campagnes | 9 | Gepland |
| Meta Ads | Kosten, resultaten, campagnes | 9 | Gepland |
| Google Business Profile | Openingstijden, reviews | 9 | Gepland |
| LinkedIn (Ads, pagina) | Resultaten | 9+ | Toekomst |
| Microsoft Ads | Resultaten | 9+ | Toekomst |
| WordPress | Sitestatus, updates, back-ups via plugin of REST | 9+ | Toekomst |
| WhatsApp | Geen koppeling; samenvatting plakken | - | Bewust niet |
| Make / Zapier / n8n | Via webhooks en API | 9 | Gepland |

## 3. Aandachtspunten

- **Google- en Meta-API's vereisen app-verificatie** (OAuth-consent screen, soms een audit). Doorlooptijd kan weken zijn. Start de aanvraag ruim voor fase 9.
- **Microsoft Graph** vereist registratie in Azure AD van De Leo Media en toestemming van een beheerder.
- **SnelStart B2B API** vereist een abonnement/sleutel per administratie; kosten en mogelijkheden eerst controleren.
- Kosten van externe diensten worden pas aangegaan na akkoord (DECISIONS).
