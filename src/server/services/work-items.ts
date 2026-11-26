import "server-only";
import { aliasedTable, and, asc, desc, eq, inArray, isNull, or, sql } from "drizzle-orm";
import { db } from "@/server/db";
import {
  clients,
  clientServices,
  employees,
  projects,
  serviceTypes,
  workItemComments,
  workItemDependencies,
  workItemEvents,
  workItems,
  workLogs,
} from "@/server/db/schema";
import {
  applyAction,
  availableActions,
  isOverdueBy,
  needsResponse,
  perspectivesFor,
  whoseTurn,
  type Action,
  type Perspective,
  type WorkItemKind,
  type WorkItemState,
} from "@/domain/work-items/rules";
import { assertCan, type Actor } from "@/server/policy";
import { getClientFields, readiness } from "./clients";
import { ConflictError, notify, projectManagerOf, todayAmsterdam, ValidationError, writeAudit } from "./shared";

export const KIND_LABELS: Record<WorkItemKind, string> = {
  taak: "Taak",
  verzoek: "Verzoek",
  overdracht: "Overdracht",
  toezegging: "Toezegging",
  klantverzoek: "Klantverzoek",
};

const requester = aliasedTable(employees, "requester");
const assignee = aliasedTable(employees, "assignee");

const listColumns = {
  id: workItems.id,
  number: workItems.number,
  kind: workItems.kind,
  title: workItems.title,
  status: workItems.status,
  responseStatus: workItems.responseStatus,
  priority: workItems.priority,
  dueDate: workItems.dueDate,
  responseDue: workItems.responseDue,
  proposedDueDate: workItems.proposedDueDate,
  expectedDoneOn: workItems.expectedDoneOn,
  requesterId: workItems.requesterId,
  assigneeId: workItems.assigneeId,
  blockedResolverId: workItems.blockedResolverId,
  blockedReason: workItems.blockedReason,
  clientId: workItems.clientId,
  clientName: clients.name,
  clientCode: clients.shortCode,
  requesterName: requester.name,
  requesterInitials: requester.initials,
  assigneeName: assignee.name,
  assigneeInitials: assignee.initials,
  completedAt: workItems.completedAt,
  updatedAt: workItems.updatedAt,
  version: workItems.version,
};

function baseList() {
  return db
    .select(listColumns)
    .from(workItems)
    .leftJoin(clients, eq(clients.id, workItems.clientId))
    .innerJoin(requester, eq(requester.id, workItems.requesterId))
    .innerJoin(assignee, eq(assignee.id, workItems.assigneeId));
}

export type WorkItemRow = Awaited<ReturnType<typeof baseList>>[number];

export function withTurn<T extends WorkItemRow>(row: T, meId: string) {
  const state = toState(row);
  return { ...row, turn: whoseTurn(state), perspectives: perspectivesFor(state, meId) };
}

const toState = (r: Pick<WorkItemRow, "kind" | "status" | "responseStatus" | "requesterId" | "assigneeId" | "blockedResolverId">): WorkItemState => ({
  kind: r.kind,
  status: r.status,
  responseStatus: r.responseStatus,
  requesterId: r.requesterId,
  assigneeId: r.assigneeId,
  blockedResolverId: r.blockedResolverId,
});

/* ───────────── Mijn werkplek ───────────── */

export async function myWorkspace(actor: Actor) {
  const rows = await baseList()
    .where(
      and(
        sql`${workItems.status} not in ('afgerond','geannuleerd')`,
        or(
          eq(workItems.assigneeId, actor.employeeId),
          eq(workItems.requesterId, actor.employeeId),
          eq(workItems.blockedResolverId, actor.employeeId),
        ),
      ),
    )
    .orderBy(asc(workItems.dueDate), asc(workItems.number));
  const today = todayAmsterdam();
  const items = rows.map((r) => withTurn(r, actor.employeeId));
  const by = (p: Perspective) => items.filter((i) => i.perspectives.includes(p));
  const mine = items.filter((i) => i.turn.who === "medewerker" && i.turn.employeeId === actor.employeeId);
  const endOfWeek = (() => {
    const d = new Date(today + "T12:00:00Z");
    const add = (7 - d.getUTCDay()) % 7;
    d.setUTCDate(d.getUTCDate() + add);
    return d.toISOString().slice(0, 10);
  })();
  // "Wacht op mij" = een collega wacht op een reactie of beslissing van mij.
  // Geaccepteerd werk in uitvoering staat in de planning (vandaag, deze week, later), niet dubbel.
  const inExecution = (i: (typeof items)[number]) =>
    (i.responseStatus === null || i.responseStatus === "geaccepteerd") &&
    ["niet_ingepland", "ingepland", "in_uitvoering", "correcties_vereist"].includes(i.status) &&
    i.turn.who === "medewerker" &&
    i.turn.employeeId === i.assigneeId;
  const waitingOnMe = by("wacht_op_mij").filter((i) => !inExecution(i));
  const planned = mine.filter((i) => !waitingOnMe.includes(i) && i.dueDate >= today);
  return {
    today,
    overdue: mine.filter((i) => i.dueDate < today),
    waitingOnMe,
    iWaitOn: by("ik_wacht_op"),
    waitingOnClient: by("wacht_op_klant"),
    todayItems: planned.filter((i) => i.dueDate === today),
    thisWeek: planned.filter((i) => i.dueDate > today && i.dueDate <= endOfWeek),
    later: planned.filter((i) => i.dueDate > endOfWeek),
    blocked: items.filter((i) => i.status === "geblokkeerd"),
  };
}

/* ───────────── Lijsten ───────────── */

export async function listWorkItems(
  actor: Actor,
  f: { clientId?: string; projectId?: string; employeeId?: string; status?: "open" | "afgerond" | "alle"; view?: string } = {},
) {
  assertCan(actor, { action: "client.view" });
  const conds = [];
  if (f.clientId) conds.push(eq(workItems.clientId, f.clientId));
  if (f.projectId) conds.push(eq(workItems.projectId, f.projectId));
  if (f.employeeId) conds.push(or(eq(workItems.assigneeId, f.employeeId), eq(workItems.requesterId, f.employeeId)));
  const status = f.status ?? "open";
  if (status === "open") conds.push(sql`${workItems.status} not in ('afgerond','geannuleerd')`);
  if (status === "afgerond") conds.push(sql`${workItems.status} in ('afgerond','geannuleerd')`);
  if (f.view === "achterstallig") conds.push(sql`${workItems.dueDate} < (now() at time zone 'Europe/Amsterdam')::date`);
  if (f.view === "geblokkeerd") conds.push(eq(workItems.status, "geblokkeerd"));
  if (f.view === "verzoeken") conds.push(inArray(workItems.kind, ["verzoek", "overdracht"]));
  if (f.view === "toezeggingen") conds.push(eq(workItems.kind, "toezegging"));
  if (f.view === "wacht_op_klant") conds.push(inArray(workItems.status, ["wacht_op_klant", "wacht_op_akkoord"]));
  const rows = await baseList()
    .where(conds.length ? and(...conds) : undefined)
    .orderBy(status === "afgerond" ? desc(workItems.completedAt) : asc(workItems.dueDate), asc(workItems.number))
    .limit(500);
  return rows.map((r) => withTurn(r, actor.employeeId));
}

/* ───────────── Detail ───────────── */

export async function getWorkItem(actor: Actor, number: number) {
  const [row] = await db
    .select({
      ...listColumns,
      description: workItems.description,
      expectedResult: workItems.expectedResult,
      deliveryProof: workItems.deliveryProof,
      rejectionReason: workItems.rejectionReason,
      estimateMinutes: workItems.estimateMinutes,
      clientServiceId: workItems.clientServiceId,
      projectId: workItems.projectId,
      sourceCommunicationId: workItems.sourceCommunicationId,
      infoRequestFieldKey: workItems.infoRequestFieldKey,
      createdAt: workItems.createdAt,
      serviceName: serviceTypes.name,
      serviceTypeId: serviceTypes.id,
      projectName: projects.name,
    })
    .from(workItems)
    .leftJoin(clients, eq(clients.id, workItems.clientId))
    .innerJoin(requester, eq(requester.id, workItems.requesterId))
    .innerJoin(assignee, eq(assignee.id, workItems.assigneeId))
    .leftJoin(clientServices, eq(clientServices.id, workItems.clientServiceId))
    .leftJoin(serviceTypes, eq(serviceTypes.id, clientServices.serviceTypeId))
    .leftJoin(projects, eq(projects.id, workItems.projectId))
    .where(eq(workItems.number, number));
  if (!row) return null;
  assertCan(actor, { action: "client.view" });

  const [comments, events, deps, dependents, logs] = await Promise.all([
    db
      .select({ id: workItemComments.id, body: workItemComments.body, createdAt: workItemComments.createdAt, author: employees.name, initials: employees.initials })
      .from(workItemComments)
      .innerJoin(employees, eq(employees.id, workItemComments.authorId))
      .where(eq(workItemComments.workItemId, row.id))
      .orderBy(asc(workItemComments.createdAt)),
    db
      .select({ id: workItemEvents.id, type: workItemEvents.type, data: workItemEvents.data, createdAt: workItemEvents.createdAt, actor: employees.name })
      .from(workItemEvents)
      .leftJoin(employees, eq(employees.id, workItemEvents.actorId))
      .where(eq(workItemEvents.workItemId, row.id))
      .orderBy(asc(workItemEvents.createdAt)),
    db
      .select({ number: workItems.number, title: workItems.title, status: workItems.status, dueDate: workItems.dueDate })
      .from(workItemDependencies)
      .innerJoin(workItems, eq(workItems.id, workItemDependencies.dependsOnId))
      .where(eq(workItemDependencies.workItemId, row.id)),
    db
      .select({ number: workItems.number, title: workItems.title, status: workItems.status, dueDate: workItems.dueDate })
      .from(workItemDependencies)
      .innerJoin(workItems, eq(workItems.id, workItemDependencies.workItemId))
      .where(eq(workItemDependencies.dependsOnId, row.id)),
    db
      .select({ id: workLogs.id, description: workLogs.description, minutes: workLogs.minutes, performedOn: workLogs.performedOn, who: employees.name })
      .from(workLogs)
      .innerJoin(employees, eq(employees.id, workLogs.employeeId))
      .where(and(eq(workLogs.workItemId, row.id), isNull(workLogs.deletedAt)))
      .orderBy(desc(workLogs.performedOn)),
  ]);

  let briefing: ReturnType<typeof readiness> | null = null;
  if (row.clientId && (row.kind === "overdracht" || row.clientServiceId)) {
    const fields = await getClientFields(actor, row.clientId);
    briefing = readiness(fields, row.serviceTypeId ?? null);
  }

  const state = toState(row);
  return {
    item: row,
    turn: whoseTurn(state),
    actions: availableActions(state, { employeeId: actor.employeeId, isManagement: actor.isManagement }),
    comments,
    events,
    dependsOn: deps,
    dependents,
    logs,
    loggedMinutes: logs.reduce((s, l) => s + (l.minutes ?? 0), 0),
    briefing,
  };
}

/* ───────────── Aanmaken ───────────── */

export type CreateWorkItemInput = {
  kind: WorkItemKind;
  title: string;
  assigneeId: string;
  dueDate: string;
  clientId?: string | null;
  clientServiceId?: string | null;
  projectId?: string | null;
  description?: string | null;
  expectedResult?: string | null;
  priority?: "laag" | "normaal" | "hoog" | "blokkerend";
  responseDue?: string | null;
  estimateMinutes?: number | null;
  sourceCommunicationId?: string | null;
  dependsOnNumbers?: number[];
  /** Overdracht versturen terwijl de dienst nog niet startklaar is. */
  allowIncomplete?: boolean;
  infoRequestFieldKey?: string | null;
};

export async function createWorkItem(actor: Actor, input: CreateWorkItemInput, txIn?: Parameters<Parameters<typeof db.transaction>[0]>[0]) {
  assertCan(actor, { action: "workItem.create" });
  const title = input.title.trim();
  if (!title) throw new ValidationError("Geef een titel op.");
  if (!input.assigneeId) throw new ValidationError("Kies wie verantwoordelijk is.");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.dueDate)) throw new ValidationError("Kies een deadline.");
  if ((input.kind === "verzoek" || input.kind === "overdracht") && !input.clientId && input.kind === "overdracht")
    throw new ValidationError("Een overdracht hoort bij een klant.");

  const run = async (tx: NonNullable<typeof txIn>) => {
    let missing: { key: string; label: string }[] = [];
    if (input.kind === "overdracht" && input.clientId) {
      let serviceTypeId: string | null = null;
      if (input.clientServiceId) {
        const [s] = await tx.select({ t: clientServices.serviceTypeId }).from(clientServices).where(eq(clientServices.id, input.clientServiceId));
        serviceTypeId = s?.t ?? null;
      }
      const r = readiness(await getClientFields(actor, input.clientId), serviceTypeId);
      missing = r.missing;
      if (!r.ready && !input.allowIncomplete)
        throw new ValidationError(`Nog niet startklaar. Ontbreekt: ${r.missing.map((m) => m.label).join(", ")}.`);
    }

    const isSelf = input.assigneeId === actor.employeeId;
    const withResponse = needsResponse(input.kind) && !isSelf;
    const [row] = await tx
      .insert(workItems)
      .values({
        kind: isSelf && needsResponse(input.kind) ? "taak" : input.kind,
        title,
        description: input.description?.trim() || null,
        expectedResult: input.expectedResult?.trim() || null,
        clientId: input.clientId || null,
        clientServiceId: input.clientServiceId || null,
        projectId: input.projectId || null,
        requesterId: actor.employeeId,
        assigneeId: input.assigneeId,
        status: "niet_ingepland",
        responseStatus: withResponse ? "nieuw" : null,
        priority: input.priority ?? "normaal",
        dueDate: input.dueDate,
        responseDue: input.responseDue || null,
        estimateMinutes: input.estimateMinutes ?? null,
        sourceCommunicationId: input.sourceCommunicationId ?? null,
        infoRequestFieldKey: input.infoRequestFieldKey ?? null,
      })
      .returning();

    for (const n of input.dependsOnNumbers ?? []) {
      const [dep] = await tx.select({ id: workItems.id }).from(workItems).where(eq(workItems.number, n));
      if (!dep) throw new ValidationError(`Werkitem #${n} bestaat niet.`);
      await tx.insert(workItemDependencies).values({ workItemId: row.id, dependsOnId: dep.id });
    }

    await tx.insert(workItemEvents).values({
      workItemId: row.id,
      actorId: actor.employeeId,
      type: "aangemaakt",
      data: missing.length ? { ontbrekend: missing.map((m) => m.label) } : null,
    });
    let clientName: string | null = null;
    if (row.clientId) [{ name: clientName }] = await tx.select({ name: clients.name }).from(clients).where(eq(clients.id, row.clientId));
    await notify(tx, actor, {
      recipientId: row.assigneeId,
      kind: `nieuw_${row.kind}`,
      title: `${KIND_LABELS[row.kind]} van ${actor.name}: ${title}`,
      body: [clientName, missing.length ? `Let op, nog niet startklaar: ${missing.map((m) => m.label).join(", ")}` : null].filter(Boolean).join(" · ") || null,
      href: `/werk/${row.number}`,
      requiresAction: true,
    });
    await writeAudit(tx, actor, { action: "work_item.create", entity: "work_item", entityId: row.id, clientId: row.clientId, after: row });
    return row;
  };
  return txIn ? run(txIn) : db.transaction(run);
}

/* ───────────── Acties ───────────── */

export async function actOnWorkItem(
  actor: Actor,
  input: {
    number: number;
    action: Action;
    expectedVersion: number;
    note?: string | null;
    proposedDueDate?: string | null;
    expectedDoneOn?: string | null;
    deliveryProof?: string | null;
    blockedReason?: string | null;
    blockedResolverId?: string | null;
    minutes?: number | null;
  },
) {
  return db.transaction(async (tx) => {
    const [w] = await tx.select().from(workItems).where(eq(workItems.number, input.number)).for("update");
    if (!w) throw new ValidationError("Werkitem niet gevonden.");
    if (w.version !== input.expectedVersion) throw new ConflictError();
    const isParty = [w.requesterId, w.assigneeId, w.blockedResolverId].includes(actor.employeeId);
    assertCan(actor, { action: "workItem.edit", isParty });

    const t = applyAction(toState(w), input.action, { employeeId: actor.employeeId, isManagement: actor.isManagement });
    const patch: Partial<typeof workItems.$inferInsert> = { updatedAt: new Date(), version: w.version + 1 };
    if (t.status) patch.status = t.status;
    if (t.responseStatus !== undefined) patch.responseStatus = t.responseStatus;

    switch (input.action) {
      case "accepteren":
        if (input.expectedDoneOn) patch.expectedDoneOn = input.expectedDoneOn;
        break;
      case "info_vragen":
      case "afwijzen":
        if (!input.note?.trim()) throw new ValidationError(input.action === "afwijzen" ? "Geef een reden op." : "Beschrijf welke informatie je nodig hebt.");
        if (input.action === "afwijzen") patch.rejectionReason = input.note.trim();
        break;
      case "deadline_voorstellen":
        if (!input.proposedDueDate) throw new ValidationError("Kies een nieuwe datum.");
        patch.proposedDueDate = input.proposedDueDate;
        break;
      case "deadline_akkoord":
        patch.dueDate = w.proposedDueDate ?? w.dueDate;
        patch.proposedDueDate = null;
        break;
      case "deadline_afwijzen":
        patch.proposedDueDate = null;
        break;
      case "opleveren":
        if (w.kind === "overdracht" && !input.deliveryProof?.trim())
          throw new ValidationError("Voeg een opleverbewijs toe (link, preview of beschrijving).");
        patch.deliveryProof = input.deliveryProof?.trim() || w.deliveryProof;
        break;
      case "blokkeren":
        if (!input.blockedReason?.trim() || !input.blockedResolverId)
          throw new ValidationError("Geef een reden en wie de blokkade moet oplossen.");
        patch.blockedReason = input.blockedReason.trim();
        patch.blockedResolverId = input.blockedResolverId;
        break;
      case "deblokkeren":
        patch.blockedReason = null;
        patch.blockedResolverId = null;
        break;
      case "afronden":
      case "goedkeuren":
        patch.completedAt = new Date();
        break;
      case "heropenen":
        patch.completedAt = null;
        patch.rejectionReason = null;
        break;
    }
    if (t.status === "geannuleerd") patch.completedAt = new Date();

    const [row] = await tx.update(workItems).set(patch).where(eq(workItems.id, w.id)).returning();
    await tx.insert(workItemEvents).values({
      workItemId: w.id,
      actorId: actor.employeeId,
      type: input.action,
      data: {
        van: w.status,
        naar: row.status,
        ...(input.note ? { notitie: input.note } : {}),
        ...(input.proposedDueDate ? { voorgesteld: input.proposedDueDate } : {}),
        ...(input.expectedDoneOn ? { verwacht: input.expectedDoneOn } : {}),
        ...(input.blockedReason ? { reden: input.blockedReason } : {}),
      },
    });
    if (input.note?.trim()) await tx.insert(workItemComments).values({ workItemId: w.id, authorId: actor.employeeId, body: input.note.trim() });

    // Werk afgerond met tijd: één werklogregel (enige bron van uren, DEC-011).
    if ((input.action === "afronden" || input.action === "opleveren") && input.minutes && w.clientId) {
      await tx.insert(workLogs).values({
        clientId: w.clientId,
        description: w.title,
        employeeId: actor.employeeId,
        performedOn: todayAmsterdam(),
        minutes: input.minutes,
        workItemId: w.id,
        clientServiceId: w.clientServiceId,
        projectId: w.projectId,
      });
    }

    if (t.notify) {
      const recipient = t.notify === "requester" ? w.requesterId : t.notify === "assignee" ? w.assigneeId : (row.blockedResolverId ?? w.assigneeId);
      await notify(tx, actor, {
        recipientId: recipient,
        kind: `actie_${input.action}`,
        title: `${actor.name}: ${ACTION_PAST[input.action]} · ${w.title}`,
        body: input.note?.trim() || (input.proposedDueDate ? `Voorgestelde deadline: ${input.proposedDueDate}` : null),
        href: `/werk/${w.number}`,
        requiresAction: t.requiresAction ?? false,
      });
    }
    // Afgerond: afhankelijke werkitems worden vrijgegeven.
    if (row.status === "afgerond") {
      const freed = await tx
        .select({ id: workItems.id, number: workItems.number, title: workItems.title, assigneeId: workItems.assigneeId })
        .from(workItemDependencies)
        .innerJoin(workItems, eq(workItems.id, workItemDependencies.workItemId))
        .where(and(eq(workItemDependencies.dependsOnId, w.id), sql`${workItems.status} not in ('afgerond','geannuleerd')`));
      for (const f of freed)
        await notify(tx, actor, {
          recipientId: f.assigneeId,
          kind: "vrijgegeven",
          title: `Vrijgegeven: ${f.title}`,
          body: `#${w.number} ${w.title} is afgerond.`,
          href: `/werk/${f.number}`,
          requiresAction: true,
        });
    }
    await writeAudit(tx, actor, { action: `work_item.${input.action}`, entity: "work_item", entityId: w.id, clientId: w.clientId, before: { status: w.status, responseStatus: w.responseStatus }, after: { status: row.status, responseStatus: row.responseStatus } });
    return row;
  });
}

const ACTION_PAST: Record<Action, string> = {
  accepteren: "geaccepteerd",
  info_vragen: "vraagt info",
  info_geleverd: "info aangeleverd",
  deadline_voorstellen: "stelt andere deadline voor",
  deadline_akkoord: "nieuwe deadline akkoord",
  deadline_afwijzen: "houdt oude deadline",
  afwijzen: "afgewezen",
  starten: "gestart",
  opleveren: "opgeleverd ter controle",
  goedkeuren: "goedgekeurd",
  correcties_vragen: "vraagt correcties",
  blokkeren: "blokkade gemeld",
  deblokkeren: "blokkade opgelost",
  wacht_op_klant: "wacht op klant",
  afronden: "afgerond",
  annuleren: "geannuleerd",
  heropenen: "heropend",
};

export async function addComment(actor: Actor, input: { number: number; body: string }) {
  if (!input.body.trim()) throw new ValidationError("Lege reactie.");
  return db.transaction(async (tx) => {
    const [w] = await tx.select().from(workItems).where(eq(workItems.number, input.number));
    if (!w) throw new ValidationError("Werkitem niet gevonden.");
    await tx.insert(workItemComments).values({ workItemId: w.id, authorId: actor.employeeId, body: input.body.trim() });
    for (const r of new Set([w.requesterId, w.assigneeId]))
      await notify(tx, actor, {
        recipientId: r,
        kind: "reactie",
        title: `${actor.name} reageerde op: ${w.title}`,
        body: input.body.trim().slice(0, 200),
        href: `/werk/${w.number}`,
      });
  });
}

export async function updateDueDate(actor: Actor, input: { number: number; dueDate: string; expectedVersion: number }) {
  return db.transaction(async (tx) => {
    const [w] = await tx.select().from(workItems).where(eq(workItems.number, input.number)).for("update");
    if (!w) throw new ValidationError("Werkitem niet gevonden.");
    if (w.version !== input.expectedVersion) throw new ConflictError();
    // Alleen de aanvrager (of management) wijzigt de deadline; de ontvanger stelt een andere voor.
    if (!(actor.isManagement || actor.employeeId === w.requesterId)) throw new ValidationError("Stel een andere deadline voor via het verzoek.");
    await tx.update(workItems).set({ dueDate: input.dueDate, version: w.version + 1, updatedAt: new Date() }).where(eq(workItems.id, w.id));
    await tx.insert(workItemEvents).values({ workItemId: w.id, actorId: actor.employeeId, type: "deadline_gewijzigd", data: { van: w.dueDate, naar: input.dueDate } });
    await notify(tx, actor, { recipientId: w.assigneeId, kind: "deadline", title: `Deadline gewijzigd: ${w.title}`, body: `${w.dueDate} → ${input.dueDate}`, href: `/werk/${w.number}` });
  });
}

/* ───────────── Escalatie (DEC-007) ───────────── */

/** Herinnering op deadlinedag, signaal aan PM na 1 werkdag. Idempotent via dedupeKey. */
export async function runDeadlineSweep(now = new Date()) {
  const today = todayAmsterdam(now);
  const open = await db
    .select()
    .from(workItems)
    .where(and(sql`${workItems.status} not in ('afgerond','geannuleerd')`, sql`${workItems.dueDate} <= ${today}`));
  let reminders = 0;
  let escalations = 0;
  await db.transaction(async (tx) => {
    for (const w of open) {
      const turn = whoseTurn(toState(w));
      const onTurn = turn.who === "medewerker" ? turn.employeeId : w.assigneeId;
      if (w.dueDate === today) {
        await notify(tx, null, {
          recipientId: onTurn,
          kind: "herinnering",
          title: `Vandaag deadline: ${w.title}`,
          href: `/werk/${w.number}`,
          requiresAction: true,
          dedupeKey: `herinnering:${w.id}:${today}`,
        });
        reminders++;
      } else if (isOverdueBy(w.dueDate, today, 1) && !w.escalatedAt) {
        const pm = w.clientId ? await projectManagerOf(tx, w.clientId) : null;
        const targets = pm
          ? [pm]
          : (await tx.select({ id: employees.id }).from(employees).where(sql`'management' = any(${employees.roles})`)).map((m) => m.id);
        for (const t of targets)
          await notify(tx, null, {
            recipientId: t,
            kind: "escalatie",
            title: `Te laat: ${w.title}`,
            body: `Deadline was ${w.dueDate}.`,
            href: `/werk/${w.number}`,
            requiresAction: true,
            dedupeKey: `escalatie:${w.id}:${t}`,
          });
        await tx.update(workItems).set({ escalatedAt: now }).where(eq(workItems.id, w.id));
        escalations++;
      }
    }
  });
  return { reminders, escalations };
}
