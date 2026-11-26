import type { Metadata } from "next";
import Link from "next/link";
import { and, ilike, isNull, or, sql, desc } from "drizzle-orm";
import { requireActor } from "@/server/context";
import { assertCan } from "@/server/policy";
import { db } from "@/server/db";
import { clients, contacts, employees, workItems } from "@/server/db/schema";
import { Empty, PageHeader, Section } from "@/components/ui";
import { StatusBadge } from "@/components/work-item-bits";

export const metadata: Metadata = { title: "Zoeken" };

export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const actor = await requireActor();
  assertCan(actor, { action: "client.view" });
  const q = ((await searchParams).q ?? "").trim().slice(0, 100);
  const like = `%${q.replace(/[%_]/g, "\\$&")}%`;
  const num = /^#?\d+$/.test(q) ? Number(q.replace("#", "")) : null;

  const [cl, wi, ct, em] = q
    ? await Promise.all([
        db.select({ id: clients.id, name: clients.name, code: clients.shortCode }).from(clients)
          .where(and(isNull(clients.deletedAt), or(ilike(clients.name, like), ilike(clients.shortCode, like), sql`similarity(${clients.name}, ${q}) > 0.3`)))
          .orderBy(sql`similarity(${clients.name}, ${q}) desc`).limit(10),
        db.select({ number: workItems.number, title: workItems.title, status: workItems.status, responseStatus: workItems.responseStatus }).from(workItems)
          .where(num ? sql`${workItems.number} = ${num}` : ilike(workItems.title, like)).orderBy(desc(workItems.updatedAt)).limit(15),
        db.select({ id: contacts.id, name: contacts.name, clientId: contacts.clientId, email: contacts.email }).from(contacts)
          .where(and(isNull(contacts.deletedAt), or(ilike(contacts.name, like), ilike(contacts.email, like)))).limit(10),
        db.select({ id: employees.id, name: employees.name, jobTitle: employees.jobTitle }).from(employees).where(ilike(employees.name, like)).limit(5),
      ])
    : [[], [], [], []];
  const none = q && !cl.length && !wi.length && !ct.length && !em.length;

  return (
    <div>
      <PageHeader title={q ? `Zoeken: ${q}` : "Zoeken"} />
      {!q && <Section><div className="pt-4"><Empty>Typ in de zoekbalk bovenaan (Ctrl K).</Empty></div></Section>}
      {none && <Section><div className="pt-4"><Empty>Niets gevonden.</Empty></div></Section>}
      {cl.length > 0 && (
        <Section title="Klanten">
          <ul className="space-y-1">{cl.map((c) => <li key={c.id}><Link className="hover:underline" href={`/klanten/${c.id}`}>{c.name}</Link> <span className="text-xs text-muted">{c.code}</span></li>)}</ul>
        </Section>
      )}
      {wi.length > 0 && (
        <Section title="Werk">
          <ul className="space-y-1">{wi.map((w) => <li key={w.number} className="flex items-center gap-2"><span className="tabular text-muted">#{w.number}</span><Link className="hover:underline" href={`/werk/${w.number}`}>{w.title}</Link><StatusBadge status={w.status} responseStatus={w.responseStatus} /></li>)}</ul>
        </Section>
      )}
      {ct.length > 0 && (
        <Section title="Contactpersonen">
          <ul className="space-y-1">{ct.map((c) => <li key={c.id}><Link className="hover:underline" href={`/klanten/${c.clientId}`}>{c.name}</Link> <span className="text-xs text-muted">{c.email}</span></li>)}</ul>
        </Section>
      )}
      {em.length > 0 && (
        <Section title="Team">
          <ul className="space-y-1">{em.map((e) => <li key={e.id}><Link className="hover:underline" href={`/team#${e.id}`}>{e.name}</Link> <span className="text-xs text-muted">{e.jobTitle}</span></li>)}</ul>
        </Section>
      )}
    </div>
  );
}
