/**
 * Integratietests tegen een echte PostgreSQL-testdatabase (TEST-PLAN §6).
 * Controleert server-side rechten, databaseregels en idempotentie.
 */
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { eq, sql } from "drizzle-orm";
import { db, pool } from "@/server/db";
import { auditLog, clientTeamMembers, employees, notifications, user, workItemDependencies, workItems } from "@/server/db/schema";
import type { Actor } from "@/server/policy";
import { ForbiddenError } from "@/server/policy";
import { createClient, setClientField, setTeamMember } from "./clients";
import { actOnWorkItem, createWorkItem, runDeadlineSweep } from "./work-items";
import { createWorkLog } from "./worklog";
import { ConflictError } from "./shared";

const tag = randomUUID().slice(0, 6);

async function makeEmployee(name: string, roles: ("medewerker" | "management")[] = ["medewerker"]): Promise<Actor> {
  const [u] = await db.insert(user).values({ id: randomUUID(), name, email: `${name.toLowerCase()}-${tag}@test.invalid` }).returning();
  const [e] = await db.insert(employees).values({ userId: u.id, name, initials: name.slice(0, 2).toUpperCase(), roles, isTestData: true }).returning();
  return { employeeId: e.id, userId: u.id, name, initials: e.initials, roles, isManagement: roles.includes("management"), isAdmin: false };
}

let pm: Actor, spec: Actor, outsider: Actor, boss: Actor;
let clientId: string;

beforeAll(async () => {
  pm = await makeEmployee(`Pm${tag}`);
  spec = await makeEmployee(`Spec${tag}`);
  outsider = await makeEmployee(`Out${tag}`);
  boss = await makeEmployee(`Boss${tag}`, ["management"]);
  const c = await createClient(pm, { name: `TEST · Int ${tag}`, shortCode: `I${tag}`.toUpperCase().slice(0, 10), projectManagerId: pm.employeeId });
  clientId = c.id;
  await db.execute(sql`insert into field_definitions (scope, section, key, label, type) values ('klantkaart','Test',${"k" + tag},'Testveld','text') on conflict do nothing`);
});

afterAll(async () => {
  await pool.end();
});

describe("rechten server-side", () => {
  it("medewerker buiten het klantteam kan de klantkaart niet wijzigen", async () => {
    const [{ id }] = (await db.execute(sql`select id from field_definitions where key = ${"k" + tag}`)).rows as { id: string }[];
    await expect(setClientField(outsider, { clientId, definitionId: id, value: "x", expectedVersion: null })).rejects.toBeInstanceOf(ForbiddenError);
    const ok = await setClientField(pm, { clientId, definitionId: id, value: "eerste", expectedVersion: null });
    expect(ok.version).toBe(1);
  });

  it("verouderde versie geeft een conflict in plaats van stil overschrijven", async () => {
    const [{ id }] = (await db.execute(sql`select id from field_definitions where key = ${"k" + tag}`)).rows as { id: string }[];
    await setClientField(pm, { clientId, definitionId: id, value: "tweede", expectedVersion: 1 });
    await expect(setClientField(pm, { clientId, definitionId: id, value: "derde", expectedVersion: 1 })).rejects.toBeInstanceOf(ConflictError);
  });

  it("alleen management wijzigt de projectmanager", async () => {
    await expect(setTeamMember(pm, { clientId, employeeId: spec.employeeId, role: "projectmanager" })).rejects.toBeInstanceOf(ForbiddenError);
    await setTeamMember(boss, { clientId, employeeId: spec.employeeId, role: "projectmanager" });
    await setTeamMember(boss, { clientId, employeeId: pm.employeeId, role: "projectmanager" });
    const pms = await db.select().from(clientTeamMembers).where(sql`${clientTeamMembers.clientId} = ${clientId} and role = 'projectmanager' and ended_at is null`);
    expect(pms).toHaveLength(1);
  });

  it("database weigert een tweede actieve projectmanager", async () => {
    await expect(db.insert(clientTeamMembers).values({ clientId, employeeId: outsider.employeeId, role: "projectmanager" })).rejects.toThrow();
  });

  it("buitenstaander kan geen actie uitvoeren op andermans verzoek", async () => {
    const w = await createWorkItem(pm, { kind: "verzoek", title: "Test", assigneeId: spec.employeeId, dueDate: "2026-12-01", clientId });
    await expect(actOnWorkItem(outsider, { number: w.number, action: "accepteren", expectedVersion: w.version })).rejects.toBeInstanceOf(ForbiddenError);
  });
});

describe("databaseregels", () => {
  it("cirkelafhankelijkheid wordt geweigerd", async () => {
    const a = await createWorkItem(pm, { kind: "taak", title: "A", assigneeId: pm.employeeId, dueDate: "2026-12-01", clientId });
    const b = await createWorkItem(pm, { kind: "taak", title: "B", assigneeId: pm.employeeId, dueDate: "2026-12-01", clientId, dependsOnNumbers: [a.number] });
    await expect(db.insert(workItemDependencies).values({ workItemId: a.id, dependsOnId: b.id })).rejects.toThrow();
  });

  it("auditlog is niet te wijzigen of te verwijderen", async () => {
    const [row] = await db.select().from(auditLog).limit(1);
    expect(row).toBeDefined();
    await expect(db.update(auditLog).set({ action: "vervalst" }).where(eq(auditLog.id, row.id))).rejects.toThrow();
    await expect(db.delete(auditLog).where(eq(auditLog.id, row.id))).rejects.toThrow();
  });

  it("werklog weigert onmogelijke tijd", async () => {
    await expect(createWorkLog(pm, { clientId, description: "x", minutes: 5000 })).rejects.toThrow();
    const ok = await createWorkLog(pm, { clientId, description: "metadata aangepast", minutes: 25 });
    expect(ok.minutes).toBe(25);
  });
});

describe("escalatie (DEC-007)", () => {
  it("signaleert te laat werk één keer bij de projectmanager, ook als het twee keer draait", async () => {
    const w = await createWorkItem(pm, { kind: "verzoek", title: `Te laat ${tag}`, assigneeId: spec.employeeId, dueDate: "2026-11-02", clientId });
    const now = new Date("2026-11-04T09:00:00+01:00");
    await runDeadlineSweep(now);
    await runDeadlineSweep(now);
    const n = await db.select().from(notifications).where(sql`${notifications.recipientId} = ${pm.employeeId} and ${notifications.kind} = 'escalatie' and ${notifications.href} = ${"/werk/" + w.number}`);
    expect(n).toHaveLength(1);
    const [after] = await db.select().from(workItems).where(eq(workItems.id, w.id));
    expect(after.escalatedAt).not.toBeNull();
  });
});
