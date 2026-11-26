"use server";

/**
 * Server actions. Elke actie: actor ophalen (sessie), service aanroepen
 * (die rechten controleert en auditlogt), pad verversen.
 */
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireActor } from "@/server/context";
import { ForbiddenError } from "@/server/policy";
import { ConflictError, ValidationError } from "@/server/services/shared";
import { DomainError, type Action } from "@/domain/work-items/rules";
import * as clientsSvc from "@/server/services/clients";
import * as wi from "@/server/services/work-items";
import * as wl from "@/server/services/worklog";
import * as notif from "@/server/services/notifications";

export type Result<T = unknown> = { ok: true; data?: T } | { ok: false; error: string };

async function run<T>(fn: () => Promise<T>): Promise<Result<T>> {
  try {
    const data = await fn();
    return { ok: true, data };
  } catch (e) {
    if (e instanceof ValidationError || e instanceof ConflictError || e instanceof ForbiddenError || e instanceof DomainError)
      return { ok: false, error: e.message };
    if (e instanceof z.ZodError) return { ok: false, error: e.issues[0]?.message ?? "Ongeldige invoer." };
    if (e && typeof e === "object" && "digest" in e) throw e; // redirect/notFound doorlaten
    const pg = (e as { cause?: { code?: string } })?.cause?.code ?? (e as { code?: string })?.code;
    if (pg === "23505") return { ok: false, error: "Dit bestaat al." };
    if (pg === "23514") return { ok: false, error: "Deze combinatie is niet toegestaan." };
    console.error(e);
    return { ok: false, error: "Er ging iets mis. Probeer het opnieuw; blijft het misgaan, meld het dan." };
  }
}

const iso = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Ongeldige datum.");
const optIso = z.union([iso, z.literal("")]).optional().nullable().transform((v) => v || null);
const optStr = z.string().optional().nullable().transform((v) => (v?.trim() ? v.trim() : null));
const optNum = z.number().int().positive().max(100000).nullable().optional();

/* ───────────── Klanten ───────────── */

export async function createClientAction(input: { name: string; shortCode: string; projectManagerId: string; website?: string }) {
  const actor = await requireActor();
  const res = await run(() => clientsSvc.createClient(actor, input));
  if (res.ok && res.data) redirect(`/klanten/${res.data.id}`);
  return res;
}

export async function setClientFieldAction(input: { clientId: string; definitionId: string; value: string | null; confirmed?: boolean; expectedVersion: number | null }) {
  const actor = await requireActor();
  const res = await run(async () => {
    const r = await clientsSvc.setClientField(actor, input);
    return { version: r.version };
  });
  revalidatePath(`/klanten/${input.clientId}`);
  return res;
}

export async function updateClientBasicsAction(input: { clientId: string; expectedVersion: number; patch: Partial<Record<clientsSvc.EditableClientKey, string | null>> }) {
  const actor = await requireActor();
  const res = await run(async () => ({ version: (await clientsSvc.updateClientBasics(actor, input)).version }));
  revalidatePath(`/klanten/${input.clientId}`);
  return res;
}

export async function setTeamMemberAction(input: { clientId: string; employeeId: string; role: "projectmanager" | "accountmanager" | "specialist" | "vervanger"; clientServiceId?: string | null }) {
  const actor = await requireActor();
  const res = await run(() => clientsSvc.setTeamMember(actor, input).then(() => undefined));
  revalidatePath(`/klanten/${input.clientId}`);
  return res;
}

export async function removeTeamMemberAction(input: { clientId: string; memberId: string }) {
  const actor = await requireActor();
  const res = await run(() => clientsSvc.removeTeamMember(actor, input));
  revalidatePath(`/klanten/${input.clientId}`);
  return res;
}

export async function addContactAction(input: { clientId: string; name: string; role?: string; email?: string; phone?: string; preferredChannel?: string; isPrimary?: boolean }) {
  const actor = await requireActor();
  const res = await run(() => clientsSvc.addContact(actor, input).then(() => undefined));
  revalidatePath(`/klanten/${input.clientId}`);
  return res;
}

export async function removeContactAction(input: { clientId: string; contactId: string }) {
  const actor = await requireActor();
  const res = await run(() => clientsSvc.removeContact(actor, input));
  revalidatePath(`/klanten/${input.clientId}`);
  return res;
}

export async function addServiceAction(input: { clientId: string; serviceTypeId: string; status?: "gepland" | "actief"; startsOn?: string | null; scopeSummary?: string | null; specialistId?: string | null }) {
  const actor = await requireActor();
  const res = await run(() => clientsSvc.addService(actor, input).then(() => undefined));
  revalidatePath(`/klanten/${input.clientId}`);
  return res;
}

export async function updateServiceStatusAction(input: { clientId: string; serviceId: string; status: "gepland" | "actief" | "opgeleverd" | "gepauzeerd" | "beeindigd" }) {
  const actor = await requireActor();
  const res = await run(() => clientsSvc.updateServiceStatus(actor, input).then(() => undefined));
  revalidatePath(`/klanten/${input.clientId}`);
  return res;
}

export async function addAgreementAction(input: { clientId: string; description: string; agreedOn: string; inScope: "ja" | "nee" | "onbekend"; clientServiceId?: string | null; confirmed?: boolean }) {
  const actor = await requireActor();
  const res = await run(() => clientsSvc.addAgreement(actor, input).then(() => undefined));
  revalidatePath(`/klanten/${input.clientId}`);
  return res;
}

/* ───────────── Werkitems ───────────── */

const createWorkItemSchema = z.object({
  kind: z.enum(["taak", "verzoek", "overdracht", "toezegging", "klantverzoek"]),
  title: z.string().trim().min(1, "Geef een titel op.").max(200),
  assigneeId: z.string().uuid("Kies wie verantwoordelijk is."),
  dueDate: iso,
  clientId: z.string().uuid().optional().nullable().or(z.literal("")).transform((v) => v || null),
  clientServiceId: z.string().uuid().optional().nullable().or(z.literal("")).transform((v) => v || null),
  description: optStr,
  expectedResult: optStr,
  priority: z.enum(["laag", "normaal", "hoog", "blokkerend"]).optional(),
  responseDue: optIso,
  estimateMinutes: optNum,
  dependsOnNumbers: z.array(z.number().int().positive()).optional(),
  allowIncomplete: z.boolean().optional(),
});

export async function createWorkItemAction(raw: z.input<typeof createWorkItemSchema>) {
  const actor = await requireActor();
  const res = await run(async () => {
    const input = createWorkItemSchema.parse(raw);
    const row = await wi.createWorkItem(actor, input);
    return { number: row.number };
  });
  revalidatePath("/", "layout");
  return res;
}

export async function actOnWorkItemAction(input: {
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
}) {
  const actor = await requireActor();
  const res = await run(() => wi.actOnWorkItem(actor, input).then(() => undefined));
  revalidatePath("/", "layout");
  return res;
}

export async function addCommentAction(input: { number: number; body: string }) {
  const actor = await requireActor();
  const res = await run(() => wi.addComment(actor, input));
  revalidatePath(`/werk/${input.number}`);
  return res;
}

export async function updateDueDateAction(input: { number: number; dueDate: string; expectedVersion: number }) {
  const actor = await requireActor();
  const res = await run(() => wi.updateDueDate(actor, input));
  revalidatePath("/", "layout");
  return res;
}

/* ───────────── Werklog en communicatie ───────────── */

export async function createWorkLogAction(input: { clientId?: string | null; quick?: string; description?: string; minutes?: number | null; performedOn?: string | null; workItemId?: string | null; link?: string | null; isExtraWork?: boolean }) {
  const actor = await requireActor();
  const res = await run(async () => {
    let { clientId, description, minutes } = input;
    if (input.quick) {
      const p = wl.parseQuickLog(input.quick);
      if (!clientId && p.clientToken) {
        const c = await wl.resolveClientToken(p.clientToken);
        if (!c) throw new ValidationError(`Klant "${p.clientToken}" niet gevonden. Gebruik de afkorting of kies een klant.`);
        clientId = c.id;
        description = p.description;
      } else {
        description = p.clientToken ? `${p.clientToken} · ${p.description}` : p.description;
      }
      minutes = minutes ?? p.minutes;
    }
    if (!clientId) throw new ValidationError("Kies een klant of begin met de afkorting, bijvoorbeeld: JAV · wat je deed · 25m");
    const row = await wl.createWorkLog(actor, { ...input, clientId, description: description ?? "", minutes });
    return { id: row.id };
  });
  revalidatePath("/", "layout");
  return res;
}

export async function deleteWorkLogAction(id: string) {
  const actor = await requireActor();
  const res = await run(() => wl.deleteWorkLog(actor, id));
  revalidatePath("/", "layout");
  return res;
}

export async function createCommunicationAction(input: Parameters<typeof wl.createCommunication>[1]) {
  const actor = await requireActor();
  const res = await run(async () => ({ id: (await wl.createCommunication(actor, input)).id }));
  revalidatePath("/", "layout");
  return res;
}

export async function setCommunicationProcessedAction(input: { id: string; status: "onverwerkt" | "verwerkt" | "geen_actie"; clientId: string }) {
  const actor = await requireActor();
  const res = await run(() => wl.setCommunicationProcessed(actor, input));
  revalidatePath(`/klanten/${input.clientId}`);
  return res;
}

/* ───────────── Inbox ───────────── */

export async function markReadAction(id: string | "alle") {
  const actor = await requireActor();
  await notif.markRead(actor, id);
  revalidatePath("/", "layout");
}

export async function archiveNotificationAction(id: string) {
  const actor = await requireActor();
  await notif.archive(actor, id);
  revalidatePath("/", "layout");
}
