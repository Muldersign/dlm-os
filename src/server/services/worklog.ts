import "server-only";
import { and, desc, eq, isNull, sql } from "drizzle-orm";
import { db } from "@/server/db";
import { agreements, clients, communications, employees, workItems, workLogs } from "@/server/db/schema";
import { assertCan, type Actor } from "@/server/policy";
import { createWorkItem, type CreateWorkItemInput } from "./work-items";
import { todayAmsterdam, ValidationError, writeAudit } from "./shared";

export { parseQuickLog } from "@/domain/worklog/parse";

export async function resolveClientToken(token: string) {
  const [c] = await db
    .select({ id: clients.id, name: clients.name })
    .from(clients)
    .where(and(isNull(clients.deletedAt), sql`lower(${clients.shortCode}) = lower(${token}) or lower(${clients.name}) = lower(${token})`))
    .limit(1);
  return c ?? null;
}

export async function createWorkLog(
  actor: Actor,
  input: { clientId: string; description: string; minutes?: number | null; performedOn?: string | null; workItemId?: string | null; link?: string | null; isExtraWork?: boolean; visibleToClient?: boolean },
) {
  assertCan(actor, { action: "workLog.create" });
  if (!input.clientId) throw new ValidationError("Kies een klant.");
  if (!input.description.trim()) throw new ValidationError("Beschrijf wat je hebt gedaan.");
  if (input.minutes != null && (input.minutes <= 0 || input.minutes > 1440)) throw new ValidationError("Tijd moet tussen 1 minuut en 24 uur liggen.");
  return db.transaction(async (tx) => {
    let serviceId: string | null = null;
    let projectId: string | null = null;
    if (input.workItemId) {
      const [w] = await tx.select().from(workItems).where(eq(workItems.id, input.workItemId));
      serviceId = w?.clientServiceId ?? null;
      projectId = w?.projectId ?? null;
    }
    const [row] = await tx
      .insert(workLogs)
      .values({
        clientId: input.clientId,
        description: input.description.trim(),
        minutes: input.minutes ?? null,
        performedOn: input.performedOn || todayAmsterdam(),
        employeeId: actor.employeeId,
        workItemId: input.workItemId ?? null,
        clientServiceId: serviceId,
        projectId,
        link: input.link || null,
        isExtraWork: !!input.isExtraWork,
        visibleToClient: !!input.visibleToClient,
      })
      .returning();
    await writeAudit(tx, actor, { action: "work_log.create", entity: "work_log", entityId: row.id, clientId: row.clientId, after: row });
    return row;
  });
}

export async function deleteWorkLog(actor: Actor, id: string) {
  return db.transaction(async (tx) => {
    const [l] = await tx.select().from(workLogs).where(eq(workLogs.id, id));
    if (!l) throw new ValidationError("Niet gevonden.");
    assertCan(actor, { action: "workLog.delete", isOwner: l.employeeId === actor.employeeId });
    await tx.update(workLogs).set({ deletedAt: new Date() }).where(eq(workLogs.id, id));
    await writeAudit(tx, actor, { action: "work_log.delete", entity: "work_log", entityId: id, clientId: l.clientId, before: l });
  });
}

export async function listWorkLogs(actor: Actor, f: { clientId?: string; employeeId?: string; limit?: number }) {
  assertCan(actor, { action: "client.view" });
  const conds = [isNull(workLogs.deletedAt)];
  if (f.clientId) conds.push(eq(workLogs.clientId, f.clientId));
  if (f.employeeId) conds.push(eq(workLogs.employeeId, f.employeeId));
  return db
    .select({
      id: workLogs.id,
      description: workLogs.description,
      minutes: workLogs.minutes,
      performedOn: workLogs.performedOn,
      createdAt: workLogs.createdAt,
      employeeId: workLogs.employeeId,
      employeeName: employees.name,
      clientId: workLogs.clientId,
      clientName: clients.name,
      workItemNumber: workItems.number,
      isExtraWork: workLogs.isExtraWork,
      link: workLogs.link,
    })
    .from(workLogs)
    .innerJoin(employees, eq(employees.id, workLogs.employeeId))
    .innerJoin(clients, eq(clients.id, workLogs.clientId))
    .leftJoin(workItems, eq(workItems.id, workLogs.workItemId))
    .where(and(...conds))
    .orderBy(desc(workLogs.performedOn), desc(workLogs.createdAt))
    .limit(f.limit ?? 200);
}

/* ───────────── Communicatie ───────────── */

export type CommunicationKind = (typeof communications.$inferSelect)["kind"];

export const COMM_KIND_LABELS: Record<CommunicationKind, string> = {
  email: "E-mail",
  telefoon: "Telefoon",
  meeting: "Meeting",
  whatsapp: "WhatsApp",
  feedback: "Klantfeedback",
  notitie: "Interne notitie",
  besluit: "Besluit",
  wijzigingsverzoek: "Wijzigingsverzoek",
};

export type FollowUp =
  | ({ type: "werkitem" } & Omit<CreateWorkItemInput, "clientId" | "sourceCommunicationId">)
  | { type: "afspraak"; description: string; inScope: "ja" | "nee" | "onbekend"; clientServiceId?: string | null };

/**
 * Communicatie vastleggen en direct opsplitsen in opvolgingen (A7 Carwash-scenario).
 * Alle opvolgingen houden een verwijzing naar het bericht.
 */
export async function createCommunication(
  actor: Actor,
  input: {
    clientId: string;
    kind: CommunicationKind;
    direction?: "in" | "uit" | "intern";
    subject?: string | null;
    body: string;
    occurredAt?: string | null;
    contactId?: string | null;
    followUps?: FollowUp[];
    noActionNeeded?: boolean;
  },
) {
  assertCan(actor, { action: "communication.create" });
  if (!input.clientId) throw new ValidationError("Kies een klant.");
  if (!input.body.trim()) throw new ValidationError("Het bericht is leeg.");
  const followUps = input.followUps ?? [];
  return db.transaction(async (tx) => {
    const [c] = await tx
      .insert(communications)
      .values({
        clientId: input.clientId,
        kind: input.kind,
        direction: input.direction ?? (input.kind === "notitie" || input.kind === "besluit" ? "intern" : "in"),
        subject: input.subject?.trim() || null,
        body: input.body.trim(),
        occurredAt: input.occurredAt ? new Date(input.occurredAt) : new Date(),
        contactId: input.contactId || null,
        authorId: actor.employeeId,
        processingStatus: followUps.length ? "verwerkt" : input.noActionNeeded || input.kind === "notitie" ? "geen_actie" : "onverwerkt",
      })
      .returning();
    for (const f of followUps) {
      if (f.type === "werkitem") {
        const rest: Omit<typeof f, "type"> & { type?: string } = { ...f };
        delete rest.type;
        await createWorkItem(actor, { ...(rest as Omit<typeof f, "type">), clientId: input.clientId, sourceCommunicationId: c.id, allowIncomplete: true }, tx);
      } else {
        // addAgreement opent een eigen transactie; hier direct in dezelfde transactie schrijven.
        await addAgreementTx(tx, actor, { clientId: input.clientId, description: f.description, inScope: f.inScope, clientServiceId: f.clientServiceId ?? null, sourceCommunicationId: c.id });
      }
    }
    await writeAudit(tx, actor, { action: "communication.create", entity: "communication", entityId: c.id, clientId: input.clientId, after: { ...c, followUps: followUps.length } });
    return c;
  });
}

async function addAgreementTx(
  tx: Parameters<Parameters<typeof db.transaction>[0]>[0],
  actor: Actor,
  a: { clientId: string; description: string; inScope: "ja" | "nee" | "onbekend"; clientServiceId: string | null; sourceCommunicationId: string },
) {
  if (!a.description.trim()) throw new ValidationError("Lege afspraak.");
  await tx.insert(agreements).values({
    clientId: a.clientId,
    description: a.description.trim(),
    agreedOn: todayAmsterdam(),
    inScope: a.inScope,
    clientServiceId: a.clientServiceId,
    agreedBy: actor.employeeId,
    sourceCommunicationId: a.sourceCommunicationId,
  });
}

export async function listCommunications(actor: Actor, clientId: string) {
  assertCan(actor, { action: "client.view" });
  const rows = await db
    .select({
      id: communications.id,
      kind: communications.kind,
      direction: communications.direction,
      subject: communications.subject,
      body: communications.body,
      occurredAt: communications.occurredAt,
      processingStatus: communications.processingStatus,
      author: employees.name,
      followUps: sql<number>`(select count(*)::int from work_items w where w.source_communication_id = ${communications.id}) + (select count(*)::int from agreements a where a.source_communication_id = ${communications.id})`,
    })
    .from(communications)
    .innerJoin(employees, eq(employees.id, communications.authorId))
    .where(eq(communications.clientId, clientId))
    .orderBy(desc(communications.occurredAt))
    .limit(200);
  return rows;
}

export async function getCommunicationFollowUps(communicationId: string) {
  return db
    .select({ number: workItems.number, title: workItems.title, status: workItems.status, assignee: employees.name, dueDate: workItems.dueDate })
    .from(workItems)
    .innerJoin(employees, eq(employees.id, workItems.assigneeId))
    .where(eq(workItems.sourceCommunicationId, communicationId));
}

export async function setCommunicationProcessed(actor: Actor, input: { id: string; status: "onverwerkt" | "verwerkt" | "geen_actie" }) {
  assertCan(actor, { action: "communication.create" });
  await db.update(communications).set({ processingStatus: input.status }).where(eq(communications.id, input.id));
}
