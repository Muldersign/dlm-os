import type { Metadata } from "next";
import Link from "next/link";
import { and, eq, isNull, sql } from "drizzle-orm";
import { requireActor } from "@/server/context";
import { db } from "@/server/db";
import { clients, clientTeamMembers, employees } from "@/server/db/schema";
import { Avatar, PageHeader, Section } from "@/components/ui";

export const metadata: Metadata = { title: "Team" };

export default async function TeamPage() {
  await requireActor();
  const rows = await db
    .select({
      id: employees.id,
      name: employees.name,
      initials: employees.initials,
      jobTitle: employees.jobTitle,
      pmOf: sql<string[]>`coalesce(array_agg(${clients.name} order by ${clients.name}) filter (where ${clientTeamMembers.role} = 'projectmanager'), '{}')`,
      teamOf: sql<number>`count(distinct ${clientTeamMembers.clientId})::int`,
    })
    .from(employees)
    .leftJoin(clientTeamMembers, and(eq(clientTeamMembers.employeeId, employees.id), isNull(clientTeamMembers.endedAt)))
    .leftJoin(clients, eq(clients.id, clientTeamMembers.clientId))
    .where(eq(employees.isActive, true))
    .groupBy(employees.id)
    .orderBy(employees.name);

  return (
    <div>
      <PageHeader title="Team" />
      <Section>
        <div className="overflow-x-auto rounded-md border border-line bg-surface mt-4">
          <table className="w-full text-sm">
            <thead className="bg-surface-muted text-left text-xs text-muted">
              <tr>
                <th className="px-3 py-2 font-medium">Naam</th>
                <th className="px-3 py-2 font-medium">Functie</th>
                <th className="px-3 py-2 font-medium">Projectmanager van</th>
                <th className="px-3 py-2 text-right font-medium">Klantteams</th>
                <th className="px-3 py-2 font-medium"></th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} id={r.id} className="border-t border-line">
                  <td className="px-3 py-2"><span className="inline-flex items-center gap-2"><Avatar initials={r.initials} />{r.name}</span></td>
                  <td className="px-3 py-2 text-muted">{r.jobTitle}</td>
                  <td className="px-3 py-2">{r.pmOf.join(", ") || <span className="text-muted">-</span>}</td>
                  <td className="tabular px-3 py-2 text-right">{r.teamOf}</td>
                  <td className="px-3 py-2 text-right"><Link href={`/klanten?pm=${r.id}`} className="text-xs text-muted hover:underline">Klanten</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>
    </div>
  );
}
