import "server-only";
import { and, asc, desc, eq, ilike, inArray, isNull, or, sql } from "drizzle-orm";
import { db } from "@/server/db";
import {
  agreements,
  clientFieldValues,
  clients,
  clientServices,
  clientTeamMembers,
  contacts,
  employees,
  fieldDefinitions,
  fieldValueHistory,
  serviceTypes,
  workItems,
  workLogs,
  communications,
} from "@/server/db/schema";
import { assertCan, type Actor } from "@/server/policy";
import { clientRelation, ConflictError, notify, ValidationError, writeAudit } from "./shared";

export type ClientStatus = (typeof clients.$inferSelect)["status"];

export const CLIENT_STATUS_LABELS: Record<ClientStatus, string> = {
  prospect: "Prospect",
  onboarding: "Onboarding",
  actief: "Actief",
  gepauzeerd: "Gepauzeerd",
  opgezegd: "Opgezegd",
  oud_klant: "Oud-klant",
};

/* ───────────── Overzicht ───────────── */

export async function listClients(
  actor: Actor,
  f: { q?: string; status?: string; owner?: string; mine?: boolean } = {},
) {
  assertCan(actor, { action: "client.view" });
  const pm = db
    .select({ clientId: clientTeamMembers.clientId, employeeId: clientTeamMembers.employeeId, name: employees.name })
    .from(clientTeamMembers)
    .innerJoin(employees, eq(employees.id, clientTeamMembers.employeeId))
    .where(and(eq(clientTeamMembers.role, "projectmanager"), isNull(clientTeamMembers.endedAt)))
    .as("pm");

  const conds = [isNull(clients.deletedAt)];
  if (f.q) conds.push(or(ilike(clients.name, `%${f.q}%`), ilike(clients.shortCode, `%${f.q}%`))!);
  if (f.status) conds.push(eq(clients.status, f.status as ClientStatus));
  if (f.owner) conds.push(eq(pm.employeeId, f.owner));
  if (f.mine)
    conds.push(
      sql`exists (select 1 from client_team_members t where t.client_id = ${clients.id} and t.employee_id = ${actor.employeeId} and t.ended_at is null)`,
    );

  return db
    .select({
      id: clients.id,
      name: clients.name,
      shortCode: clients.shortCode,
      status: clients.status,
      nextUpdateDue: clients.nextUpdateDue,
      pmId: pm.employeeId,
      pmName: pm.name,
      openItems: sql<number>`(select count(*)::int from work_items w where w.client_id = ${clients.id} and w.status not in ('afgerond','geannuleerd'))`,
      overdueItems: sql<number>`(select count(*)::int from work_items w where w.client_id = ${clients.id} and w.status not in ('afgerond','geannuleerd') and w.due_date < (now() at time zone 'Europe/Amsterdam')::date)`,
      blockedItems: sql<number>`(select count(*)::int from work_items w where w.client_id = ${clients.id} and w.status = 'geblokkeerd')`,
      nextDeadline: sql<string | null>`(select min(w.due_date)::text from work_items w where w.client_id = ${clients.id} and w.status not in ('afgerond','geannuleerd'))`,
      lastWork: sql<string | null>`(select max(l.performed_on)::text from work_logs l where l.client_id = ${clients.id} and l.deleted_at is null)`,
      lastContact: sql<string | null>`(select max(c.occurred_at)::text from communications c where c.client_id = ${clients.id})`,
      services: sql<string[]>`coalesce((select array_agg(st.name order by st.name) from client_services cs join service_types st on st.id = cs.service_type_id where cs.client_id = ${clients.id} and cs.status in ('gepland','actief')), '{}')`,
    })
    .from(clients)
    .leftJoin(pm, eq(pm.clientId, clients.id))
    .where(and(...conds))
    .orderBy(asc(clients.name));
}

/* ───────────── Aanmaken ───────────── */

export async function createClient(
  actor: Actor,
  input: { name: string; shortCode: string; projectManagerId: string; status?: ClientStatus; website?: string },
) {
  assertCan(actor, { action: "client.create" });
  const name = input.name.trim();
  const shortCode = input.shortCode.trim().toUpperCase();
  if (!name) throw new ValidationError("Vul een bedrijfsnaam in.");
  if (!/^[A-Z0-9-]{2,12}$/.test(shortCode)) throw new ValidationError("Afkorting: 2 tot 12 letters of cijfers.");

  return db.transaction(async (tx) => {
    const dup = await tx
      .select({ id: clients.id, name: clients.name })
      .from(clients)
      .where(or(sql`lower(${clients.shortCode}) = lower(${shortCode})`, sql`lower(${clients.name}) = lower(${name})`))
      .limit(1);
    if (dup.length) throw new ValidationError(`Er bestaat al een klant "${dup[0].name}" met deze naam of afkorting.`);

    const [c] = await tx
      .insert(clients)
      .values({ name, shortCode, status: input.status ?? "onboarding", website: input.website || null, createdBy: actor.employeeId })
      .returning();
    await tx.insert(clientTeamMembers).values({ clientId: c.id, employeeId: input.projectManagerId, role: "projectmanager" });
    await writeAudit(tx, actor, { action: "client.create", entity: "client", entityId: c.id, clientId: c.id, after: c });
    await notify(tx, actor, {
      recipientId: input.projectManagerId,
      kind: "klant_toegewezen",
      title: `Je bent projectmanager van ${name}`,
      href: `/klanten/${c.id}`,
    });
    return c;
  });
}

/* ───────────── Detail ───────────── */

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function getClient(actor: Actor, id: string) {
  assertCan(actor, { action: "client.view" });
  if (!UUID.test(id)) return null;
  const [c] = await db.select().from(clients).where(and(eq(clients.id, id), isNull(clients.deletedAt)));
  if (!c) return null;
  const [team, svc, cts, rel] = await Promise.all([
    db
      .select({
        id: clientTeamMembers.id,
        role: clientTeamMembers.role,
        employeeId: employees.id,
        name: employees.name,
        initials: employees.initials,
        serviceId: clientTeamMembers.clientServiceId,
      })
      .from(clientTeamMembers)
      .innerJoin(employees, eq(employees.id, clientTeamMembers.employeeId))
      .where(and(eq(clientTeamMembers.clientId, id), isNull(clientTeamMembers.endedAt)))
      .orderBy(asc(clientTeamMembers.role)),
    db
      .select({
        id: clientServices.id,
        status: clientServices.status,
        startsOn: clientServices.startsOn,
        endsOn: clientServices.endsOn,
        scopeSummary: clientServices.scopeSummary,
        serviceTypeId: serviceTypes.id,
        name: serviceTypes.name,
        discipline: serviceTypes.discipline,
        billingModel: serviceTypes.billingModel,
      })
      .from(clientServices)
      .innerJoin(serviceTypes, eq(serviceTypes.id, clientServices.serviceTypeId))
      .where(eq(clientServices.clientId, id))
      .orderBy(asc(serviceTypes.name)),
    db
      .select()
      .from(contacts)
      .where(and(eq(contacts.clientId, id), isNull(contacts.deletedAt)))
      .orderBy(desc(contacts.isPrimary), asc(contacts.name)),
    clientRelation(db, actor, id),
  ]);
  const pm = team.find((t) => t.role === "projectmanager") ?? null;
  return {
    client: c,
    team,
    services: svc,
    contacts: cts,
    pm,
    canEdit: actor.isManagement || rel.isTeamMember,
    canEditTeam: actor.isManagement || rel.isProjectManager,
  };
}

/* ───────────── Velden (klantkaart + dienstbriefing + startklaar) ───────────── */

export type FieldRow = {
  definitionId: string;
  scope: string;
  section: string;
  key: string;
  label: string;
  help: string | null;
  type: string;
  options: string[] | null;
  required: boolean;
  serviceTypeId: string | null;
  value: string | null;
  confirmed: boolean;
  version: number | null;
  updatedAt: Date | null;
  updatedByName: string | null;
};

export async function getClientFields(actor: Actor, clientId: string): Promise<FieldRow[]> {
  assertCan(actor, { action: "client.view" });
  const rows = await db
    .select({
      definitionId: fieldDefinitions.id,
      scope: fieldDefinitions.scope,
      section: fieldDefinitions.section,
      key: fieldDefinitions.key,
      label: fieldDefinitions.label,
      help: fieldDefinitions.help,
      type: fieldDefinitions.type,
      options: fieldDefinitions.options,
      required: fieldDefinitions.required,
      serviceTypeId: fieldDefinitions.serviceTypeId,
      value: clientFieldValues.value,
      confirmed: sql<boolean>`coalesce(${clientFieldValues.confirmed}, false)`,
      version: clientFieldValues.version,
      updatedAt: clientFieldValues.updatedAt,
      updatedByName: employees.name,
    })
    .from(fieldDefinitions)
    .leftJoin(
      clientFieldValues,
      and(eq(clientFieldValues.fieldDefinitionId, fieldDefinitions.id), eq(clientFieldValues.clientId, clientId)),
    )
    .leftJoin(employees, eq(employees.id, clientFieldValues.updatedBy))
    .where(eq(fieldDefinitions.isActive, true))
    .orderBy(asc(fieldDefinitions.scope), asc(fieldDefinitions.sort));
  return rows;
}

const filled = (v: string | null | undefined) => v != null && v.trim() !== "" && v !== "false";

/** Startklaar per dienst: verplichte algemene velden + verplichte velden van die dienst. */
export function readiness(fields: FieldRow[], serviceTypeId: string | null) {
  const relevant = fields.filter(
    (f) => f.required && (f.scope === "startklaar" || f.scope === "dienst") && (f.serviceTypeId === null || f.serviceTypeId === serviceTypeId),
  );
  const missing = relevant.filter((f) => !filled(f.value));
  return {
    total: relevant.length,
    done: relevant.length - missing.length,
    pct: relevant.length ? Math.round(((relevant.length - missing.length) / relevant.length) * 100) : 100,
    missing: missing.map((m) => ({ key: m.key, label: m.label })),
    ready: missing.length === 0,
  };
}

export async function setClientField(
  actor: Actor,
  input: { clientId: string; definitionId: string; value: string | null; confirmed?: boolean; expectedVersion: number | null },
) {
  return db.transaction(async (tx) => {
    const rel = await clientRelation(tx, actor, input.clientId);
    assertCan(actor, { action: "client.edit", rel });
    const [def] = await tx.select().from(fieldDefinitions).where(eq(fieldDefinitions.id, input.definitionId));
    if (!def) throw new ValidationError("Onbekend veld.");
    const value = input.value?.trim() ? input.value.trim() : null;

    const [current] = await tx
      .select()
      .from(clientFieldValues)
      .where(and(eq(clientFieldValues.clientId, input.clientId), eq(clientFieldValues.fieldDefinitionId, def.id)))
      .for("update");

    if ((current?.version ?? null) !== input.expectedVersion) throw new ConflictError();
    const confirmed = input.confirmed ?? (current?.value === value ? current.confirmed : false);
    if (current && current.value === value && current.confirmed === confirmed) return current;

    let row;
    if (current) {
      [row] = await tx
        .update(clientFieldValues)
        .set({
          value,
          confirmed,
          confirmedAt: confirmed ? (current.confirmed ? current.confirmedAt : new Date()) : null,
          updatedBy: actor.employeeId,
          updatedAt: new Date(),
          version: current.version + 1,
        })
        .where(eq(clientFieldValues.id, current.id))
        .returning();
    } else {
      [row] = await tx
        .insert(clientFieldValues)
        .values({
          clientId: input.clientId,
          fieldDefinitionId: def.id,
          value,
          confirmed,
          confirmedAt: confirmed ? new Date() : null,
          updatedBy: actor.employeeId,
        })
        .returning();
    }
    if ((current?.value ?? null) !== value) {
      await tx.insert(fieldValueHistory).values({
        clientId: input.clientId,
        entity: def.scope,
        fieldKey: def.key,
        fieldLabel: def.label,
        oldValue: current?.value ?? null,
        newValue: value,
        changedBy: actor.employeeId,
      });
      // Briefing gewijzigd: specialisten met een open overdracht voor deze klant krijgen een melding met de wijziging.
      const watchers = await tx
        .selectDistinct({ assigneeId: workItems.assigneeId, id: workItems.id, number: workItems.number })
        .from(workItems)
        .where(
          and(
            eq(workItems.clientId, input.clientId),
            inArray(workItems.kind, ["overdracht", "verzoek"]),
            sql`${workItems.status} not in ('afgerond','geannuleerd')`,
          ),
        );
      const [{ name: clientName }] = await tx.select({ name: clients.name }).from(clients).where(eq(clients.id, input.clientId));
      for (const w of watchers) {
        await notify(tx, actor, {
          recipientId: w.assigneeId,
          kind: "briefing_gewijzigd",
          title: `${clientName}: "${def.label}" gewijzigd`,
          body: `Was: ${current?.value ?? "(leeg)"}\nNu: ${value ?? "(leeg)"}`,
          href: `/werk/${w.number}`,
        });
      }
    }
    await writeAudit(tx, actor, {
      action: "client.field.set",
      entity: "client_field",
      entityId: def.key,
      clientId: input.clientId,
      before: current ? { value: current.value, confirmed: current.confirmed } : null,
      after: { value, confirmed },
    });
    return row;
  });
}

export async function getFieldHistory(actor: Actor, clientId: string, limit = 50) {
  assertCan(actor, { action: "client.view" });
  return db
    .select({
      id: fieldValueHistory.id,
      fieldLabel: fieldValueHistory.fieldLabel,
      oldValue: fieldValueHistory.oldValue,
      newValue: fieldValueHistory.newValue,
      changedAt: fieldValueHistory.changedAt,
      changedBy: employees.name,
    })
    .from(fieldValueHistory)
    .leftJoin(employees, eq(employees.id, fieldValueHistory.changedBy))
    .where(eq(fieldValueHistory.clientId, clientId))
    .orderBy(desc(fieldValueHistory.changedAt))
    .limit(limit);
}

/* ───────────── Basisgegevens ───────────── */

const EDITABLE = ["name", "tradeName", "status", "kvk", "vatNumber", "website", "industry", "region", "address", "communicationPreference", "driveFolderUrl", "nextUpdateDue", "particulars"] as const;
export type EditableClientKey = (typeof EDITABLE)[number];

export async function updateClientBasics(
  actor: Actor,
  input: { clientId: string; expectedVersion: number; patch: Partial<Record<EditableClientKey, string | null>> },
) {
  return db.transaction(async (tx) => {
    const rel = await clientRelation(tx, actor, input.clientId);
    assertCan(actor, { action: "client.edit", rel });
    const [cur] = await tx.select().from(clients).where(eq(clients.id, input.clientId)).for("update");
    if (!cur) throw new ValidationError("Klant niet gevonden.");
    if (cur.version !== input.expectedVersion) throw new ConflictError();
    const patch: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(input.patch)) {
      if (!(EDITABLE as readonly string[]).includes(k)) continue;
      const val = typeof v === "string" ? v.trim() || null : v;
      if (k === "name" && !val) throw new ValidationError("Bedrijfsnaam is verplicht.");
      patch[k] = val;
    }
    const [row] = await tx
      .update(clients)
      .set({ ...patch, version: cur.version + 1, updatedAt: new Date() })
      .where(eq(clients.id, cur.id))
      .returning();
    for (const k of Object.keys(patch)) {
      const before = (cur as Record<string, unknown>)[k] ?? null;
      const after = (row as Record<string, unknown>)[k] ?? null;
      if (String(before) !== String(after))
        await tx.insert(fieldValueHistory).values({
          clientId: cur.id,
          entity: "klant",
          fieldKey: k,
          fieldLabel: BASIC_LABELS[k as EditableClientKey] ?? k,
          oldValue: before == null ? null : String(before),
          newValue: after == null ? null : String(after),
          changedBy: actor.employeeId,
        });
    }
    await writeAudit(tx, actor, { action: "client.update", entity: "client", entityId: cur.id, clientId: cur.id, before: cur, after: row });
    return row;
  });
}

export const BASIC_LABELS: Record<EditableClientKey, string> = {
  name: "Bedrijfsnaam",
  tradeName: "Handelsnaam",
  status: "Status",
  kvk: "KvK-nummer",
  vatNumber: "Btw-nummer",
  website: "Website",
  industry: "Branche",
  region: "Werkgebied",
  address: "Adres",
  communicationPreference: "Communicatievoorkeur",
  driveFolderUrl: "Google Drive-map",
  nextUpdateDue: "Volgende klantupdate",
  particulars: "Bijzonderheden",
};

/* ───────────── Team, contacten, diensten, afspraken ───────────── */

export async function setTeamMember(
  actor: Actor,
  input: { clientId: string; employeeId: string; role: "projectmanager" | "accountmanager" | "specialist" | "vervanger"; clientServiceId?: string | null },
) {
  return db.transaction(async (tx) => {
    const rel = await clientRelation(tx, actor, input.clientId);
    if (input.role === "projectmanager") assertCan(actor, { action: "client.changeProjectManager" });
    else assertCan(actor, { action: "client.editTeam", rel });
    if (input.role === "projectmanager" || input.role === "accountmanager" || input.role === "vervanger") {
      await tx
        .update(clientTeamMembers)
        .set({ endedAt: new Date(), updatedAt: new Date() })
        .where(and(eq(clientTeamMembers.clientId, input.clientId), eq(clientTeamMembers.role, input.role), isNull(clientTeamMembers.endedAt)));
    }
    const [row] = await tx
      .insert(clientTeamMembers)
      .values({ clientId: input.clientId, employeeId: input.employeeId, role: input.role, clientServiceId: input.clientServiceId ?? null })
      .returning();
    const [{ name }] = await tx.select({ name: clients.name }).from(clients).where(eq(clients.id, input.clientId));
    await notify(tx, actor, {
      recipientId: input.employeeId,
      kind: "klantteam",
      title: `Je bent toegevoegd aan het klantteam van ${name} (${input.role})`,
      href: `/klanten/${input.clientId}`,
    });
    await writeAudit(tx, actor, { action: "client.team.set", entity: "client_team", entityId: row.id, clientId: input.clientId, after: row });
    return row;
  });
}

export async function removeTeamMember(actor: Actor, input: { clientId: string; memberId: string }) {
  return db.transaction(async (tx) => {
    const rel = await clientRelation(tx, actor, input.clientId);
    assertCan(actor, { action: "client.editTeam", rel });
    const [m] = await tx.select().from(clientTeamMembers).where(eq(clientTeamMembers.id, input.memberId));
    if (!m || m.clientId !== input.clientId) throw new ValidationError("Teamlid niet gevonden.");
    if (m.role === "projectmanager") throw new ValidationError("Een klant heeft altijd een projectmanager. Wijs eerst een nieuwe aan.");
    await tx.update(clientTeamMembers).set({ endedAt: new Date() }).where(eq(clientTeamMembers.id, m.id));
    await writeAudit(tx, actor, { action: "client.team.remove", entity: "client_team", entityId: m.id, clientId: input.clientId, before: m });
  });
}

export async function addContact(
  actor: Actor,
  input: { clientId: string; name: string; role?: string; email?: string; phone?: string; preferredChannel?: string; isPrimary?: boolean },
) {
  if (!input.name.trim()) throw new ValidationError("Vul een naam in.");
  return db.transaction(async (tx) => {
    const rel = await clientRelation(tx, actor, input.clientId);
    assertCan(actor, { action: "client.edit", rel });
    if (input.isPrimary) await tx.update(contacts).set({ isPrimary: false }).where(eq(contacts.clientId, input.clientId));
    const [row] = await tx
      .insert(contacts)
      .values({
        clientId: input.clientId,
        name: input.name.trim(),
        role: input.role || null,
        email: input.email || null,
        phone: input.phone || null,
        preferredChannel: input.preferredChannel || null,
        isPrimary: !!input.isPrimary,
      })
      .returning();
    await writeAudit(tx, actor, { action: "contact.create", entity: "contact", entityId: row.id, clientId: input.clientId, after: row });
    return row;
  });
}

export async function removeContact(actor: Actor, input: { clientId: string; contactId: string }) {
  return db.transaction(async (tx) => {
    const rel = await clientRelation(tx, actor, input.clientId);
    assertCan(actor, { action: "client.edit", rel });
    await tx
      .update(contacts)
      .set({ deletedAt: new Date() })
      .where(and(eq(contacts.id, input.contactId), eq(contacts.clientId, input.clientId)));
    await writeAudit(tx, actor, { action: "contact.delete", entity: "contact", entityId: input.contactId, clientId: input.clientId });
  });
}

export async function addService(
  actor: Actor,
  input: { clientId: string; serviceTypeId: string; status?: "gepland" | "actief" | "opgeleverd" | "gepauzeerd" | "beeindigd"; startsOn?: string | null; scopeSummary?: string | null; specialistId?: string | null },
) {
  return db.transaction(async (tx) => {
    const rel = await clientRelation(tx, actor, input.clientId);
    assertCan(actor, { action: "client.edit", rel });
    const [row] = await tx
      .insert(clientServices)
      .values({
        clientId: input.clientId,
        serviceTypeId: input.serviceTypeId,
        status: input.status ?? "gepland",
        startsOn: input.startsOn || null,
        scopeSummary: input.scopeSummary || null,
      })
      .returning();
    if (input.specialistId) {
      await tx.insert(clientTeamMembers).values({ clientId: input.clientId, employeeId: input.specialistId, role: "specialist", clientServiceId: row.id });
    }
    await writeAudit(tx, actor, { action: "service.create", entity: "client_service", entityId: row.id, clientId: input.clientId, after: row });
    return row;
  });
}

export async function updateServiceStatus(actor: Actor, input: { clientId: string; serviceId: string; status: "gepland" | "actief" | "opgeleverd" | "gepauzeerd" | "beeindigd" }) {
  return db.transaction(async (tx) => {
    const rel = await clientRelation(tx, actor, input.clientId);
    assertCan(actor, { action: "client.edit", rel });
    const [row] = await tx
      .update(clientServices)
      .set({ status: input.status, updatedAt: new Date(), endsOn: ["opgeleverd", "beeindigd"].includes(input.status) ? sql`coalesce(${clientServices.endsOn}, current_date)` : clientServices.endsOn })
      .where(and(eq(clientServices.id, input.serviceId), eq(clientServices.clientId, input.clientId)))
      .returning();
    await writeAudit(tx, actor, { action: "service.status", entity: "client_service", entityId: input.serviceId, clientId: input.clientId, after: { status: input.status } });
    return row;
  });
}

export async function listAgreements(actor: Actor, clientId: string) {
  assertCan(actor, { action: "client.view" });
  return db
    .select({
      id: agreements.id,
      description: agreements.description,
      agreedOn: agreements.agreedOn,
      inScope: agreements.inScope,
      confirmed: agreements.confirmed,
      agreedBy: employees.name,
      serviceName: serviceTypes.name,
      sourceCommunicationId: agreements.sourceCommunicationId,
    })
    .from(agreements)
    .leftJoin(employees, eq(employees.id, agreements.agreedBy))
    .leftJoin(clientServices, eq(clientServices.id, agreements.clientServiceId))
    .leftJoin(serviceTypes, eq(serviceTypes.id, clientServices.serviceTypeId))
    .where(and(eq(agreements.clientId, clientId), isNull(agreements.deletedAt)))
    .orderBy(desc(agreements.agreedOn), desc(agreements.createdAt));
}

export async function addAgreement(
  actor: Actor,
  input: { clientId: string; description: string; agreedOn: string; inScope: "ja" | "nee" | "onbekend"; clientServiceId?: string | null; confirmed?: boolean; sourceCommunicationId?: string | null },
) {
  if (!input.description.trim()) throw new ValidationError("Beschrijf de afspraak.");
  return db.transaction(async (tx) => {
    const rel = await clientRelation(tx, actor, input.clientId);
    assertCan(actor, { action: "client.edit", rel });
    const [row] = await tx
      .insert(agreements)
      .values({
        clientId: input.clientId,
        description: input.description.trim(),
        agreedOn: input.agreedOn,
        inScope: input.inScope,
        clientServiceId: input.clientServiceId || null,
        confirmed: !!input.confirmed,
        agreedBy: actor.employeeId,
        sourceCommunicationId: input.sourceCommunicationId ?? null,
      })
      .returning();
    // Buiten scope = meerwerk: signaal naar management (Arshed) (hoofdstuk 1).
    if (input.inScope === "nee") {
      const mgmt = await tx.select({ id: employees.id }).from(employees).where(and(sql`'management' = any(${employees.roles})`, eq(employees.isActive, true)));
      const [{ name }] = await tx.select({ name: clients.name }).from(clients).where(eq(clients.id, input.clientId));
      for (const m of mgmt)
        await notify(tx, actor, {
          recipientId: m.id,
          kind: "meerwerk",
          title: `Meerwerk vastgelegd bij ${name}`,
          body: row.description,
          href: `/klanten/${input.clientId}?tab=afspraken`,
        });
    }
    await writeAudit(tx, actor, { action: "agreement.create", entity: "agreement", entityId: row.id, clientId: input.clientId, after: row });
    return row;
  });
}

export async function listServiceTypes() {
  return db.select().from(serviceTypes).where(eq(serviceTypes.isActive, true)).orderBy(asc(serviceTypes.name));
}

export async function listEmployees() {
  return db
    .select({ id: employees.id, name: employees.name, initials: employees.initials, jobTitle: employees.jobTitle, roles: employees.roles, disciplines: employees.disciplines })
    .from(employees)
    .where(eq(employees.isActive, true))
    .orderBy(asc(employees.name));
}

/** Tijdlijn: werklog + communicatie + wijzigingen, nieuwste eerst. */
export async function clientTimeline(actor: Actor, clientId: string, limit = 30) {
  assertCan(actor, { action: "client.view" });
  const [logs, comms, changes] = await Promise.all([
    db
      .select({ id: workLogs.id, at: workLogs.createdAt, date: workLogs.performedOn, text: workLogs.description, minutes: workLogs.minutes, who: employees.name })
      .from(workLogs)
      .innerJoin(employees, eq(employees.id, workLogs.employeeId))
      .where(and(eq(workLogs.clientId, clientId), isNull(workLogs.deletedAt)))
      .orderBy(desc(workLogs.performedOn), desc(workLogs.createdAt))
      .limit(limit),
    db
      .select({ id: communications.id, at: communications.occurredAt, kind: communications.kind, subject: communications.subject, body: communications.body, who: employees.name, processing: communications.processingStatus })
      .from(communications)
      .innerJoin(employees, eq(employees.id, communications.authorId))
      .where(eq(communications.clientId, clientId))
      .orderBy(desc(communications.occurredAt))
      .limit(limit),
    getFieldHistory(actor, clientId, limit),
  ]);
  type Entry = { id: string; at: Date; type: "werk" | "communicatie" | "wijziging"; title: string; detail?: string | null; who: string | null };
  const out: Entry[] = [
    ...logs.map((l) => ({ id: l.id, at: l.at, type: "werk" as const, title: l.text, detail: l.minutes ? `${l.minutes} min` : null, who: l.who })),
    ...comms.map((c) => ({ id: c.id, at: c.at, type: "communicatie" as const, title: c.subject || c.body.slice(0, 120), detail: c.kind, who: c.who })),
    ...changes.map((h) => ({ id: h.id, at: h.changedAt, type: "wijziging" as const, title: `${h.fieldLabel} gewijzigd`, detail: h.newValue, who: h.changedBy })),
  ];
  return out.sort((a, b) => +b.at - +a.at).slice(0, limit);
}
