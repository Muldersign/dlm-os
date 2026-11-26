/**
 * Datamodel De Leo Media OS, versie 1.
 * Zie docs/DATABASE.md voor toelichting. De klant is het anker: vrijwel elke
 * operationele tabel heeft een client_id.
 */
import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  date,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

const ts = (name: string) => timestamp(name, { withTimezone: true });
const id = () => uuid("id").primaryKey().default(sql`gen_random_uuid()`);
const audit = {
  createdAt: ts("created_at").notNull().defaultNow(),
  updatedAt: ts("updated_at").notNull().defaultNow(),
  version: integer("version").notNull().default(1),
};

/* ───────────────────────── Authenticatie (Better Auth) ───────────────────────── */

export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  twoFactorEnabled: boolean("two_factor_enabled").default(false),
  createdAt: ts("created_at").notNull().defaultNow(),
  updatedAt: ts("updated_at").notNull().defaultNow(),
});

export const session = pgTable(
  "session",
  {
    id: text("id").primaryKey(),
    expiresAt: ts("expires_at").notNull(),
    token: text("token").notNull().unique(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    createdAt: ts("created_at").notNull().defaultNow(),
    updatedAt: ts("updated_at").notNull().defaultNow(),
  },
  (t) => [index("session_user_idx").on(t.userId)],
);

export const account = pgTable(
  "account",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: ts("access_token_expires_at"),
    refreshTokenExpiresAt: ts("refresh_token_expires_at"),
    scope: text("scope"),
    password: text("password"),
    createdAt: ts("created_at").notNull().defaultNow(),
    updatedAt: ts("updated_at").notNull().defaultNow(),
  },
  (t) => [index("account_user_idx").on(t.userId)],
);

export const verification = pgTable("verification", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: ts("expires_at").notNull(),
  createdAt: ts("created_at").notNull().defaultNow(),
  updatedAt: ts("updated_at").notNull().defaultNow(),
});

export const twoFactor = pgTable(
  "two_factor",
  {
    id: text("id").primaryKey(),
    secret: text("secret").notNull(),
    backupCodes: text("backup_codes").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    verified: boolean("verified").default(true),
    failedVerificationCount: integer("failed_verification_count").default(0),
    lockedUntil: ts("locked_until"),
  },
  (t) => [index("two_factor_user_idx").on(t.userId), index("two_factor_secret_idx").on(t.secret)],
);

/* ───────────────────────── Organisatie ───────────────────────── */

export const systemRole = pgEnum("system_role", ["beheerder", "management", "medewerker"]);

export const employees = pgTable("employees", {
  id: id(),
  userId: text("user_id")
    .notNull()
    .unique()
    .references(() => user.id),
  name: text("name").notNull(),
  initials: text("initials").notNull(),
  jobTitle: text("job_title"),
  disciplines: text("disciplines").array().notNull().default(sql`'{}'::text[]`),
  roles: systemRole("roles").array().notNull().default(sql`'{medewerker}'::system_role[]`),
  contractHoursPerWeek: integer("contract_hours_per_week"),
  backupEmployeeId: uuid("backup_employee_id"),
  isActive: boolean("is_active").notNull().default(true),
  isTestData: boolean("is_test_data").notNull().default(false),
  ...audit,
});

/* ───────────────────────── Klant ───────────────────────── */

export const clientStatus = pgEnum("client_status", [
  "prospect",
  "onboarding",
  "actief",
  "gepauzeerd",
  "opgezegd",
  "oud_klant",
]);

export const clients = pgTable(
  "clients",
  {
    id: id(),
    name: text("name").notNull(),
    tradeName: text("trade_name"),
    shortCode: text("short_code").notNull(),
    status: clientStatus("status").notNull().default("onboarding"),
    kvk: text("kvk"),
    vatNumber: text("vat_number"),
    website: text("website"),
    industry: text("industry"),
    region: text("region"),
    address: text("address"),
    communicationPreference: text("communication_preference"),
    driveFolderUrl: text("drive_folder_url"),
    nextUpdateDue: date("next_update_due"),
    particulars: text("particulars"),
    isTestData: boolean("is_test_data").notNull().default(false),
    deletedAt: ts("deleted_at"),
    createdBy: uuid("created_by").references(() => employees.id),
    ...audit,
  },
  (t) => [
    uniqueIndex("clients_short_code_uq").on(sql`lower(${t.shortCode})`),
    uniqueIndex("clients_kvk_uq").on(t.kvk).where(sql`${t.kvk} is not null`),
    index("clients_name_trgm").using("gin", sql`${t.name} gin_trgm_ops`),
  ],
);

export const contacts = pgTable(
  "contacts",
  {
    id: id(),
    clientId: uuid("client_id")
      .notNull()
      .references(() => clients.id),
    name: text("name").notNull(),
    role: text("role"),
    email: text("email"),
    phone: text("phone"),
    preferredChannel: text("preferred_channel"),
    isPrimary: boolean("is_primary").notNull().default(false),
    deletedAt: ts("deleted_at"),
    ...audit,
  },
  (t) => [index("contacts_client_idx").on(t.clientId)],
);

export const serviceTypes = pgTable("service_types", {
  id: id(),
  name: text("name").notNull().unique(),
  discipline: text("discipline").notNull(),
  billingModel: text("billing_model").notNull().default("eenmalig"),
  isActive: boolean("is_active").notNull().default(true),
  ...audit,
});

export const clientServiceStatus = pgEnum("client_service_status", [
  "gepland",
  "actief",
  "gepauzeerd",
  "opgeleverd",
  "beeindigd",
]);

export const clientServices = pgTable(
  "client_services",
  {
    id: id(),
    clientId: uuid("client_id")
      .notNull()
      .references(() => clients.id),
    serviceTypeId: uuid("service_type_id")
      .notNull()
      .references(() => serviceTypes.id),
    status: clientServiceStatus("status").notNull().default("gepland"),
    startsOn: date("starts_on"),
    endsOn: date("ends_on"),
    scopeSummary: text("scope_summary"),
    ...audit,
  },
  (t) => [index("client_services_client_idx").on(t.clientId)],
);

export const clientTeamRole = pgEnum("client_team_role", [
  "projectmanager",
  "accountmanager",
  "specialist",
  "vervanger",
]);

export const clientTeamMembers = pgTable(
  "client_team_members",
  {
    id: id(),
    clientId: uuid("client_id")
      .notNull()
      .references(() => clients.id),
    employeeId: uuid("employee_id")
      .notNull()
      .references(() => employees.id),
    role: clientTeamRole("role").notNull(),
    clientServiceId: uuid("client_service_id").references(() => clientServices.id),
    endedAt: ts("ended_at"),
    ...audit,
  },
  (t) => [
    // Precies één actieve projectmanager per klant (DEC-005).
    uniqueIndex("one_active_pm_per_client")
      .on(t.clientId)
      .where(sql`${t.role} = 'projectmanager' and ${t.endedAt} is null`),
    index("client_team_employee_idx").on(t.employeeId),
  ],
);

/**
 * Configureerbare velden voor klantkaart, briefings en startklaar-checks.
 * scope = 'klantkaart' | 'briefing' | 'startklaar'.
 * serviceTypeId gevuld = veld hoort bij een specifieke dienst.
 */
export const fieldDefinitions = pgTable(
  "field_definitions",
  {
    id: id(),
    scope: text("scope").notNull(),
    section: text("section").notNull(),
    key: text("key").notNull(),
    label: text("label").notNull(),
    help: text("help"),
    type: text("type").notNull().default("text"),
    options: jsonb("options").$type<string[]>(),
    required: boolean("required").notNull().default(false),
    serviceTypeId: uuid("service_type_id").references(() => serviceTypes.id),
    sort: integer("sort").notNull().default(0),
    isActive: boolean("is_active").notNull().default(true),
    ...audit,
  },
  (t) => [uniqueIndex("field_def_uq").on(t.scope, t.key, sql`coalesce(${t.serviceTypeId}, '00000000-0000-0000-0000-000000000000'::uuid)`)],
);

/** Waarde per klant per veld. Eén bron: briefings verwijzen hiernaar. */
export const clientFieldValues = pgTable(
  "client_field_values",
  {
    id: id(),
    clientId: uuid("client_id")
      .notNull()
      .references(() => clients.id),
    fieldDefinitionId: uuid("field_definition_id")
      .notNull()
      .references(() => fieldDefinitions.id),
    value: text("value"),
    confirmed: boolean("confirmed").notNull().default(false),
    confirmedAt: ts("confirmed_at"),
    updatedBy: uuid("updated_by").references(() => employees.id),
    ...audit,
  },
  (t) => [uniqueIndex("client_field_value_uq").on(t.clientId, t.fieldDefinitionId)],
);

export const fieldValueHistory = pgTable(
  "field_value_history",
  {
    id: id(),
    clientId: uuid("client_id")
      .notNull()
      .references(() => clients.id),
    entity: text("entity").notNull(),
    fieldKey: text("field_key").notNull(),
    fieldLabel: text("field_label").notNull(),
    oldValue: text("old_value"),
    newValue: text("new_value"),
    changedBy: uuid("changed_by").references(() => employees.id),
    changedAt: ts("changed_at").notNull().defaultNow(),
  },
  (t) => [index("fvh_client_idx").on(t.clientId, t.changedAt)],
);

export const agreements = pgTable(
  "agreements",
  {
    id: id(),
    clientId: uuid("client_id")
      .notNull()
      .references(() => clients.id),
    clientServiceId: uuid("client_service_id").references(() => clientServices.id),
    description: text("description").notNull(),
    agreedOn: date("agreed_on").notNull(),
    agreedBy: uuid("agreed_by").references(() => employees.id),
    inScope: text("in_scope").notNull().default("onbekend"),
    confirmed: boolean("confirmed").notNull().default(false),
    sourceCommunicationId: uuid("source_communication_id"),
    deletedAt: ts("deleted_at"),
    ...audit,
  },
  (t) => [
    index("agreements_client_idx").on(t.clientId),
    check("agreements_scope_chk", sql`${t.inScope} in ('ja','nee','onbekend')`),
  ],
);

/* ───────────────────────── Projecten ───────────────────────── */

export const projectStatus = pgEnum("project_status", [
  "voorbereiding",
  "lopend",
  "on_hold",
  "opgeleverd",
  "geannuleerd",
]);

export const projects = pgTable(
  "projects",
  {
    id: id(),
    clientId: uuid("client_id")
      .notNull()
      .references(() => clients.id),
    clientServiceId: uuid("client_service_id").references(() => clientServices.id),
    name: text("name").notNull(),
    kind: text("kind").notNull().default("project"),
    status: projectStatus("status").notNull().default("voorbereiding"),
    projectManagerId: uuid("project_manager_id").references(() => employees.id),
    leadSpecialistId: uuid("lead_specialist_id").references(() => employees.id),
    scope: text("scope"),
    goals: text("goals"),
    startsOn: date("starts_on"),
    clientDeadline: date("client_deadline"),
    internalDeadline: date("internal_deadline"),
    reviewDate: date("review_date"),
    budgetMinutes: integer("budget_minutes"),
    ...audit,
  },
  (t) => [index("projects_client_idx").on(t.clientId)],
);

export const projectPhases = pgTable(
  "project_phases",
  {
    id: id(),
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    sort: integer("sort").notNull(),
    status: text("status").notNull().default("open"),
    ...audit,
  },
  (t) => [index("project_phases_project_idx").on(t.projectId)],
);

/* ───────────────────────── Werkitems ───────────────────────── */

export const workItemKind = pgEnum("work_item_kind", [
  "taak",
  "verzoek",
  "overdracht",
  "toezegging",
  "klantverzoek",
]);

export const workItemStatus = pgEnum("work_item_status", [
  "concept",
  "niet_ingepland",
  "ingepland",
  "in_uitvoering",
  "wacht_op_collega",
  "wacht_op_klant",
  "interne_controle",
  "wacht_op_akkoord",
  "correcties_vereist",
  "geblokkeerd",
  "afgerond",
  "geannuleerd",
]);

export const responseStatus = pgEnum("response_status", [
  "nieuw",
  "geaccepteerd",
  "info_gevraagd",
  "deadline_voorgesteld",
  "afgewezen",
]);

export const priority = pgEnum("priority", ["laag", "normaal", "hoog", "blokkerend"]);

export const workItems = pgTable(
  "work_items",
  {
    id: id(),
    number: integer("number").generatedAlwaysAsIdentity().notNull().unique(),
    kind: workItemKind("kind").notNull().default("taak"),
    title: text("title").notNull(),
    description: text("description"),
    expectedResult: text("expected_result"),
    clientId: uuid("client_id").references(() => clients.id),
    clientServiceId: uuid("client_service_id").references(() => clientServices.id),
    projectId: uuid("project_id").references(() => projects.id),
    projectPhaseId: uuid("project_phase_id").references(() => projectPhases.id),
    parentId: uuid("parent_id"),
    requesterId: uuid("requester_id")
      .notNull()
      .references(() => employees.id),
    assigneeId: uuid("assignee_id")
      .notNull()
      .references(() => employees.id),
    status: workItemStatus("status").notNull().default("niet_ingepland"),
    responseStatus: responseStatus("response_status"),
    priority: priority("priority").notNull().default("normaal"),
    dueDate: date("due_date").notNull(),
    responseDue: date("response_due"),
    proposedDueDate: date("proposed_due_date"),
    expectedDoneOn: date("expected_done_on"),
    scheduledOn: date("scheduled_on"),
    estimateMinutes: integer("estimate_minutes"),
    weight: integer("weight").notNull().default(1),
    blockedReason: text("blocked_reason"),
    blockedResolverId: uuid("blocked_resolver_id").references(() => employees.id),
    waitingOnContactId: uuid("waiting_on_contact_id").references(() => contacts.id),
    deliveryProof: text("delivery_proof"),
    rejectionReason: text("rejection_reason"),
    infoRequestFieldKey: text("info_request_field_key"),
    sourceCommunicationId: uuid("source_communication_id"),
    completedAt: ts("completed_at"),
    escalatedAt: ts("escalated_at"),
    ...audit,
  },
  (t) => [
    index("wi_assignee_open_idx").on(t.assigneeId, t.status).where(sql`${t.completedAt} is null`),
    index("wi_requester_idx").on(t.requesterId, t.responseStatus),
    index("wi_client_due_idx").on(t.clientId, t.dueDate),
    index("wi_project_idx").on(t.projectId),
    check(
      "wi_blocked_needs_reason",
      sql`${t.status} <> 'geblokkeerd' or (${t.blockedReason} is not null and ${t.blockedResolverId} is not null)`,
    ),
  ],
);

export const workItemDependencies = pgTable(
  "work_item_dependencies",
  {
    workItemId: uuid("work_item_id")
      .notNull()
      .references(() => workItems.id, { onDelete: "cascade" }),
    dependsOnId: uuid("depends_on_id")
      .notNull()
      .references(() => workItems.id, { onDelete: "cascade" }),
    createdAt: ts("created_at").notNull().defaultNow(),
  },
  (t) => [
    primaryKey({ columns: [t.workItemId, t.dependsOnId] }),
    check("wid_no_self", sql`${t.workItemId} <> ${t.dependsOnId}`),
  ],
);

export const workItemComments = pgTable(
  "work_item_comments",
  {
    id: id(),
    workItemId: uuid("work_item_id")
      .notNull()
      .references(() => workItems.id, { onDelete: "cascade" }),
    authorId: uuid("author_id")
      .notNull()
      .references(() => employees.id),
    body: text("body").notNull(),
    createdAt: ts("created_at").notNull().defaultNow(),
  },
  (t) => [index("wic_item_idx").on(t.workItemId, t.createdAt)],
);

export const workItemEvents = pgTable(
  "work_item_events",
  {
    id: id(),
    workItemId: uuid("work_item_id")
      .notNull()
      .references(() => workItems.id, { onDelete: "cascade" }),
    actorId: uuid("actor_id").references(() => employees.id),
    type: text("type").notNull(),
    data: jsonb("data").$type<Record<string, unknown>>(),
    createdAt: ts("created_at").notNull().defaultNow(),
  },
  (t) => [index("wie_item_idx").on(t.workItemId, t.createdAt)],
);

/* ───────────────────────── Werklog en communicatie ───────────────────────── */

export const workLogs = pgTable(
  "work_logs",
  {
    id: id(),
    clientId: uuid("client_id")
      .notNull()
      .references(() => clients.id),
    description: text("description").notNull(),
    employeeId: uuid("employee_id")
      .notNull()
      .references(() => employees.id),
    performedOn: date("performed_on").notNull(),
    minutes: integer("minutes"),
    clientServiceId: uuid("client_service_id").references(() => clientServices.id),
    projectId: uuid("project_id").references(() => projects.id),
    workItemId: uuid("work_item_id").references(() => workItems.id),
    link: text("link"),
    billable: boolean("billable"),
    isExtraWork: boolean("is_extra_work").notNull().default(false),
    visibleToClient: boolean("visible_to_client").notNull().default(false),
    createdAt: ts("created_at").notNull().defaultNow(),
    deletedAt: ts("deleted_at"),
  },
  (t) => [
    index("wl_client_idx").on(t.clientId, t.performedOn),
    index("wl_employee_idx").on(t.employeeId, t.performedOn),
    check("wl_minutes_chk", sql`${t.minutes} is null or (${t.minutes} > 0 and ${t.minutes} <= 1440)`),
  ],
);

export const communicationKind = pgEnum("communication_kind", [
  "email",
  "telefoon",
  "meeting",
  "whatsapp",
  "feedback",
  "notitie",
  "besluit",
  "wijzigingsverzoek",
]);

export const communications = pgTable(
  "communications",
  {
    id: id(),
    clientId: uuid("client_id")
      .notNull()
      .references(() => clients.id),
    kind: communicationKind("kind").notNull(),
    direction: text("direction").notNull().default("in"),
    occurredAt: ts("occurred_at").notNull().defaultNow(),
    subject: text("subject"),
    body: text("body").notNull(),
    contactId: uuid("contact_id").references(() => contacts.id),
    authorId: uuid("author_id")
      .notNull()
      .references(() => employees.id),
    processingStatus: text("processing_status").notNull().default("onverwerkt"),
    createdAt: ts("created_at").notNull().defaultNow(),
  },
  (t) => [
    index("comm_client_idx").on(t.clientId, t.occurredAt),
    check("comm_processing_chk", sql`${t.processingStatus} in ('onverwerkt','verwerkt','geen_actie')`),
  ],
);

/* ───────────────────────── Systeem ───────────────────────── */

export const notifications = pgTable(
  "notifications",
  {
    id: id(),
    recipientId: uuid("recipient_id")
      .notNull()
      .references(() => employees.id),
    actorId: uuid("actor_id").references(() => employees.id),
    kind: text("kind").notNull(),
    requiresAction: boolean("requires_action").notNull().default(false),
    title: text("title").notNull(),
    body: text("body"),
    href: text("href").notNull(),
    readAt: ts("read_at"),
    archivedAt: ts("archived_at"),
    createdAt: ts("created_at").notNull().defaultNow(),
    dedupeKey: text("dedupe_key"),
  },
  (t) => [
    index("notif_recipient_idx").on(t.recipientId, t.archivedAt, t.createdAt),
    uniqueIndex("notif_dedupe_uq").on(t.dedupeKey).where(sql`${t.dedupeKey} is not null`),
  ],
);

/** Append-only. De applicatierol krijgt geen UPDATE/DELETE (zie migratie). */
export const auditLog = pgTable(
  "audit_log",
  {
    id: id(),
    actorId: uuid("actor_id"),
    action: text("action").notNull(),
    entity: text("entity").notNull(),
    entityId: text("entity_id"),
    clientId: uuid("client_id"),
    before: jsonb("before"),
    after: jsonb("after"),
    at: ts("at").notNull().defaultNow(),
  },
  (t) => [index("audit_entity_idx").on(t.entity, t.entityId), index("audit_client_idx").on(t.clientId, t.at)],
);
