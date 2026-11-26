import "server-only";
import { and, eq, isNull } from "drizzle-orm";
import type { Db, Tx } from "@/server/db";
import { auditLog, clientTeamMembers, notifications } from "@/server/db/schema";
import type { Actor, ClientRelation } from "@/server/policy";

type Conn = Db | Tx;

export async function writeAudit(
  tx: Conn,
  actor: Actor | null,
  entry: { action: string; entity: string; entityId?: string; clientId?: string | null; before?: unknown; after?: unknown },
) {
  await tx.insert(auditLog).values({
    actorId: actor?.employeeId ?? null,
    action: entry.action,
    entity: entry.entity,
    entityId: entry.entityId ?? null,
    clientId: entry.clientId ?? null,
    before: entry.before ?? null,
    after: entry.after ?? null,
  });
}

export async function notify(
  tx: Conn,
  actor: Actor | null,
  n: {
    recipientId: string;
    kind: string;
    title: string;
    body?: string | null;
    href: string;
    requiresAction?: boolean;
    dedupeKey?: string;
  },
) {
  // Geen melding naar jezelf over je eigen handeling (PRODUCT-REQUIREMENTS 2.9).
  if (actor && n.recipientId === actor.employeeId) return;
  await tx
    .insert(notifications)
    .values({
      recipientId: n.recipientId,
      actorId: actor?.employeeId ?? null,
      kind: n.kind,
      title: n.title,
      body: n.body ?? null,
      href: n.href,
      requiresAction: n.requiresAction ?? false,
      dedupeKey: n.dedupeKey ?? null,
    })
    .onConflictDoNothing();
}

export async function clientRelation(tx: Conn, actor: Actor, clientId: string): Promise<ClientRelation> {
  const rows = await tx
    .select({ role: clientTeamMembers.role })
    .from(clientTeamMembers)
    .where(
      and(
        eq(clientTeamMembers.clientId, clientId),
        eq(clientTeamMembers.employeeId, actor.employeeId),
        isNull(clientTeamMembers.endedAt),
      ),
    );
  return { isProjectManager: rows.some((r) => r.role === "projectmanager"), isTeamMember: rows.length > 0 };
}

export async function projectManagerOf(tx: Conn, clientId: string): Promise<string | null> {
  const [row] = await tx
    .select({ employeeId: clientTeamMembers.employeeId })
    .from(clientTeamMembers)
    .where(
      and(
        eq(clientTeamMembers.clientId, clientId),
        eq(clientTeamMembers.role, "projectmanager"),
        isNull(clientTeamMembers.endedAt),
      ),
    )
    .limit(1);
  return row?.employeeId ?? null;
}

/** Vandaag in Europe/Amsterdam als ISO-datum. */
export function todayAmsterdam(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Amsterdam" }).format(now);
}

export class ConflictError extends Error {
  constructor(message = "Iemand anders heeft dit intussen gewijzigd. Ververs de pagina en probeer het opnieuw.") {
    super(message);
  }
}

export class ValidationError extends Error {}
