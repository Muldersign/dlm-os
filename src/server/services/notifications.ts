import "server-only";
import { and, desc, eq, isNull, sql } from "drizzle-orm";
import { db } from "@/server/db";
import { employees, notifications } from "@/server/db/schema";
import type { Actor } from "@/server/policy";

export async function listNotifications(actor: Actor, f: { archived?: boolean } = {}) {
  return db
    .select({
      id: notifications.id,
      kind: notifications.kind,
      title: notifications.title,
      body: notifications.body,
      href: notifications.href,
      requiresAction: notifications.requiresAction,
      readAt: notifications.readAt,
      createdAt: notifications.createdAt,
      actor: employees.name,
    })
    .from(notifications)
    .leftJoin(employees, eq(employees.id, notifications.actorId))
    .where(
      and(
        eq(notifications.recipientId, actor.employeeId),
        f.archived ? sql`${notifications.archivedAt} is not null` : isNull(notifications.archivedAt),
      ),
    )
    .orderBy(desc(notifications.requiresAction), desc(notifications.createdAt))
    .limit(200);
}

export async function unreadCounts(actor: Actor) {
  const [r] = await db
    .select({
      unread: sql<number>`count(*) filter (where ${notifications.readAt} is null)::int`,
      action: sql<number>`count(*) filter (where ${notifications.readAt} is null and ${notifications.requiresAction})::int`,
    })
    .from(notifications)
    .where(and(eq(notifications.recipientId, actor.employeeId), isNull(notifications.archivedAt)));
  return r;
}

export async function markRead(actor: Actor, id: string | "alle") {
  const own = eq(notifications.recipientId, actor.employeeId);
  await db
    .update(notifications)
    .set({ readAt: new Date() })
    .where(id === "alle" ? and(own, isNull(notifications.readAt)) : and(own, eq(notifications.id, id)));
}

export async function archive(actor: Actor, id: string) {
  await db
    .update(notifications)
    .set({ archivedAt: new Date(), readAt: sql`coalesce(${notifications.readAt}, now())` })
    .where(and(eq(notifications.recipientId, actor.employeeId), eq(notifications.id, id)));
}
