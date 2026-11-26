# Database

Laatst bijgewerkt: 26-11-2026 · PostgreSQL 16 · Status: conceptueel model, voorstel

## 1. Principes

1. **De klant is het anker.** Vrijwel elke operationele tabel heeft `client_id` (direct of via een ouder) zodat alles in het klantdossier samenkomt.
2. **Eén bron per soort informatie.** Uren alleen in `work_logs`. Afspraken alleen in `agreements`. Contactgegevens alleen in `contacts`.
3. **Afgeleid = berekend.** Voortgang, "aan zet", klantgezondheid en capaciteit zijn views of functies, geen bewerkbare kolommen.
4. **Standaardkolommen** op elke tabel: `id uuid` (UUIDv7, sorteerbaar), `created_at`, `created_by`, `updated_at`, `updated_by`, `version int` (optimistic locking), `deleted_at` (soft delete waar zinvol).
5. **Tijd** als `timestamptz` (UTC opgeslagen, weergave Europe/Amsterdam). Datums zonder tijd (deadlines) als `date`.
6. **Bedragen** als `numeric(12,2)` met `currency` (standaard EUR). Nooit float.
7. **Statussen** als Postgres-enum of referentietabel; transities worden afgedwongen in `packages/domain`.
8. **Custom fields** alleen waar nodig, via definities + JSONB met validatie. Kernvelden zijn altijd echte kolommen.

## 2. Entiteiten per domein

### 2.1 Organisatie

| Tabel | Belangrijkste kolommen | Opmerking |
|---|---|---|
| `users` | email, name, avatar_url, is_active, two_factor_enabled | Beheerd door Better Auth (ook `sessions`, `accounts`, `verifications`, `two_factors`) |
| `employees` | user_id, job_title, contract_hours_per_week, work_days (smallint[]), buffer_pct, backup_employee_id | Operationeel profiel |
| `employee_confidential` | employee_id, salary, hourly_cost, hr_notes | **Aparte tabel met RLS**, alleen management |
| `teams`, `team_members` | name / team_id, employee_id | |
| `disciplines`, `employee_disciplines` | code (web, seo, ads, social, photo_video, design, pm, sales, admin) | Instelbaar |
| `roles`, `role_permissions`, `user_roles` | role, action, resource, scope | Rechtenmodel, zie USER-ROLES.md |
| `absences` | employee_id, starts_on, ends_on, type, status | Verlof, ziekte |

### 2.2 Klant

| Tabel | Belangrijkste kolommen | Opmerking |
|---|---|---|
| `clients` | name, trade_name, short_code (bijv. JAV), status (prospect, onboarding, actief, gepauzeerd, opgezegd, oud-klant), kvk, vat_number, website, industry, region, logo_file_id, communication_preference, next_update_due | `short_code` uniek, gebruikt in snelinvoer |
| `client_locations` | client_id, address, is_primary | Vestigingen |
| `client_domains` | client_id, domain | Uniek per domein, helpt dubbelen voorkomen |
| `contacts` | client_id, name, role, email, phone, preferred_channel, is_primary | |
| `client_team_members` | client_id, employee_id, role (project_manager, account_manager, specialist, backup), client_service_id (nullable) | Constraint: precies één actieve project_manager per klant |
| `client_profile_values` | client_id, field_definition_id, value jsonb, confirmed_by_client bool, confirmed_at | Marketing-, huisstijl- en interne velden van de klantkaart |
| `field_definitions` | entity (client_profile, briefing), section, key, label, type (text, rich_text, select, multi_select, date, number, url, file, reference), options, required, sort | Configureerbaar |
| `field_value_history` | entity, entity_id, field_definition_id, old_value, new_value, changed_by, changed_at | Wie, wanneer, vorige waarde |

### 2.3 Briefings

| Tabel | Kolommen | Opmerking |
|---|---|---|
| `briefing_templates`, `briefing_template_versions` | kind (algemeen, strategisch, dienst, project, campagne, shoot), fields (verwijzing naar field_definitions + per veld: verplicht, verantwoordelijke rol, nodig-voor-fase) | Versiebeheer |
| `briefings` | client_id, kind, template_version_id, client_service_id?, project_id?, status (concept, ter controle, overgedragen, gearchiveerd), completeness_pct (afgeleid), handed_over_at, handed_over_to | |
| `briefing_values` | briefing_id, field_definition_id, value jsonb, source (eigen, klantkaart), responsible_employee_id, needed_by | Waarde met `source = klantkaart` verwijst en kopieert niet |
| `briefing_versions` | briefing_id, version, snapshot jsonb, approved_by, approved_at | Vastgelegde versie bij overdracht en goedkeuring |

### 2.4 Commercieel (fase 7, model nu al vastgelegd)

`leads`, `opportunities`, `quotes`, `quote_versions`, `quote_lines` (dienst, omschrijving, scope, uitsluitingen, eenmalig/terugkerend, bedrag, btw, korting), `contracts`, `contract_lines` (looptijd, opzegtermijn, prijs, indexatie), `price_changes`.

### 2.5 Diensten en uitvoering

| Tabel | Kolommen | Opmerking |
|---|---|---|
| `service_types` | name, discipline, billing_model (eenmalig, maand, kwartaal, jaar, strippenkaart, nacalculatie), active | Dienstencatalogus |
| `service_templates`, `service_template_versions` | service_type_id, phases, task_templates, checklists, access_requirements, default_lead_time_days, recurring_tasks, report_frequency | Versie bevroren zodra gebruikt |
| `client_services` | client_id, service_type_id, template_version_id, status (gepland, actief, gepauzeerd, beëindigd, opgeleverd), starts_on, ends_on, scope_summary, contract_line_id?, quote_line_id? | De **verkochte** dienst |
| `agreements` | client_id, client_service_id?, description, agreed_on, agreed_by_employee_id, agreed_with_contact_id, in_scope (ja, nee, onbekend), confirmed bool, source_communication_id? | Wat is beloofd |
| `projects` | client_id, client_service_id?, name, kind (project, aanvullende opdracht, meerwerk), status, project_manager_id, lead_specialist_id, scope, goals, starts_on, client_deadline, internal_deadline, review_date, budget_hours, template_version_id | |
| `project_phases` | project_id, name, sort, status, starts_on, ends_on, is_milestone | |
| `work_periods` | client_service_id, period_start, period_end, status | `UNIQUE (client_service_id, period_start)` = idempotente generatie |

### 2.6 Werkitems (kern van samenwerking)

| Tabel | Kolommen |
|---|---|
| `work_items` | kind (taak, subtaak, verzoek, overdracht, toezegging, klantverzoek), title, description, client_id?, client_service_id?, project_id?, project_phase_id?, work_period_id?, parent_id? (subtaak), requester_id, assignee_id, status, response_status (nieuw, geaccepteerd, info_gevraagd, deadline_voorgesteld, afgewezen; alleen bij verzoek/overdracht), waiting_on (geen, collega, klant), waiting_on_contact_id?, priority, response_due, due_date, proposed_due_date, scheduled_on, estimate_minutes, weight, acceptance_criteria, blocked_reason, blocked_resolver_id, delivery_proof, source_communication_id?, completed_at, cancelled_reason |
| `work_item_watchers` | work_item_id, employee_id |
| `work_item_dependencies` | work_item_id, depends_on_id | Trigger weigert cycli (recursieve CTE-check) |
| `work_item_checklist_items` | work_item_id, label, done, done_by, done_at |
| `work_item_comments` | work_item_id, author_id, body, visibility (intern, extern) |
| `work_item_events` | work_item_id, type, from, to, actor_id, at | Statushistorie |

**Afgeleid: `v_work_item_turn`** (view) bepaalt per open werkitem wie aan zet is (zie WORKFLOWS §2). Alle "wacht op"-lijsten zijn queries op deze view. Geen dubbele records.

### 2.7 Vastleggen en communicatie

| Tabel | Kolommen |
|---|---|
| `work_logs` | client_id (verplicht), description (verplicht), employee_id, performed_on, minutes?, client_service_id?, project_id?, work_item_id?, work_period_id?, billable, is_extra_work, visible_to_client, link, result |
| `timers` | employee_id, work_item_id?, client_id?, started_at | Bij stoppen ontstaat één `work_log`; max één lopende timer per medewerker |
| `communications` | client_id, kind (email, telefoon, meeting, whatsapp, feedback, notitie, besluit, wijzigingsverzoek), direction (in, uit, intern), occurred_at, subject, body, contact_id?, visibility, processing_status (onverwerkt, verwerkt, geen_actie), external_message_id? (uniek, voorkomt dubbele mailimport) |
| `communication_links` | communication_id, target_type (work_item, agreement, opportunity, project), target_id | Eén bericht → meerdere acties, bron blijft bekend |

### 2.8 Bestanden, goedkeuringen, toegangen

| Tabel | Kolommen |
|---|---|
| `files` | client_id, category, tags, storage (s3, google_drive, extern), storage_key / external_url, mime, size, sha256 (dedup), visibility, usage_rights |
| `file_versions` | file_id, version, storage_key, sha256, uploaded_by, status (concept, definitief) |
| `file_links` | file_id, target_type, target_id |
| `approvals` | subject_type, subject_id, subject_version (verplicht), kind (intern, extern), status (open, feedback, correctie, afgewezen, akkoord), requested_by, decided_by_employee_id / decided_by_contact_id, decided_at, note |
| `access_items` | client_id, client_service_id?, platform, required_permission, responsible_id, requested_on, due_on, status (nodig, aangevraagd, klant_gemeld, gecontroleerd, werkt_niet, ingetrokken), received_on, verified_on, guide_id, vault_reference | **Geen wachtwoorden**, alleen verwijzing naar de kluis |

### 2.9 Discipline-registers (fase 6)

`websites` (client_id, url, cms, hosting_provider, registrar, licenses, renewal_dates, backup_policy, notes), `website_pages` (website_id, url, page_type, main_keyword, secondary_keywords, intent, meta_current, meta_new, content_status, structured_data, optimization_status, responsible_id), `ad_accounts` (client_id, platform, account_id, budget_monthly, fee, tracking_status), `ad_change_log`, `content_items` + `content_variants` (per platform), `shoots`, `shot_list_items`.

### 2.10 Systeem

| Tabel | Doel |
|---|---|
| `notifications` | recipient_id, kind, requires_action, subject_type/id, read_at, archived_at, snoozed_until |
| `notification_preferences` | per medewerker en soort: direct, samenvatting, uit |
| `domain_events` | outbox: type, payload, occurred_at, processed_at |
| `automation_rules`, `automation_runs` | runs met `UNIQUE (rule_id, event_id)`, status, fout, ketendiepte |
| `integration_connections` | provider, scope, status, token_ciphertext (versleuteld, zie SECURITY), last_sync_at |
| `sync_logs` | connection_id, started_at, finished_at, status, items, error |
| `audit_log` | actor_id, action, entity, entity_id, before, after, ip, at | **Append-only**: applicatierol heeft alleen `INSERT`, geen `UPDATE`/`DELETE` |
| `saved_views` | owner_id, entity, filters, columns, shared |
| `settings` | key, value jsonb (termijnen, standaarden) |
| `kb_articles`, `kb_article_versions`, `kb_links` | Kennisbank, gekoppeld aan taaktemplates |

## 3. Relatieschema (kern)

```
clients ─┬─< contacts
         ├─< client_team_members >── employees ──< absences
         ├─< client_profile_values >── field_definitions
         ├─< briefings ─< briefing_values
         ├─< agreements
         ├─< client_services ─┬─< projects ─< project_phases
         │                    └─< work_periods
         ├─< work_items (ook via project / periode) ─< work_item_dependencies
         ├─< work_logs
         ├─< communications ─< communication_links >─ (work_items | agreements | ...)
         ├─< files ─< file_versions
         └─< access_items
```

## 4. Indexen en constraints (selectie)

- `work_items (assignee_id, status) WHERE completed_at IS NULL`, `(requester_id, response_status)`, `(client_id, due_date)`.
- `work_logs (client_id, performed_on DESC)`, `(employee_id, performed_on)`.
- `communications (client_id, occurred_at DESC)`, `UNIQUE (external_message_id)`.
- `client_team_members`: partial unique index op `(client_id) WHERE role = 'project_manager' AND ends_on IS NULL`.
- `clients`: `UNIQUE (kvk) WHERE kvk IS NOT NULL`, `UNIQUE (short_code)`.
- Trigram-indexen op namen voor zoeken.

## 5. Gelijktijdig bewerken

Elke update stuurt `version` mee. Komt die niet overeen, dan geeft de server een conflict terug met de actuele waarde; de interface toont beide en laat de gebruiker kiezen. Velden van de klantkaart worden per veld opgeslagen, zodat twee mensen die verschillende velden bewerken nooit conflicteren.

## 6. Migraties en data

- Migraties als SQL in `packages/db/migrations`, gegenereerd door Drizzle en handmatig gecontroleerd. Nooit wijzigen na uitrol.
- Seed-data alleen voor ontwikkeling en test, herkenbaar met prefix `TEST ·` en `is_test_data = true`.
- Import van bestaande klanten via een eenmalig, herhaalbaar importscript met dry-run.
