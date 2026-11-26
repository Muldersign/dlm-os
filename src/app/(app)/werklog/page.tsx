import type { Metadata } from "next";
import { requireActor } from "@/server/context";
import { listWorkLogs } from "@/server/services/worklog";
import { ButtonLink, PageHeader, Section, Tabs } from "@/components/ui";
import { WorkLogTable } from "@/components/work-log-table";

export const metadata: Metadata = { title: "Werklog" };

export default async function WorkLogPage({ searchParams }: { searchParams: Promise<{ wie?: string }> }) {
  const actor = await requireActor();
  const { wie = "ik" } = await searchParams;
  const rows = await listWorkLogs(actor, { employeeId: wie === "ik" ? actor.employeeId : undefined, limit: 300 });
  return (
    <div>
      <PageHeader title="Werklog" actions={<ButtonLink href="/vastleggen?soort=werklog" variant="primary">Werk vastleggen</ButtonLink>}>
        <Tabs active={wie} items={[{ key: "ik", label: "Mijn werk", href: "/werklog?wie=ik" }, { key: "team", label: "Heel het team", href: "/werklog?wie=team" }]} />
      </PageHeader>
      <Section>
        <div className="pt-4">
          <WorkLogTable rows={rows} showClient />
        </div>
      </Section>
    </div>
  );
}
