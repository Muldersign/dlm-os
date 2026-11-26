import type { Metadata } from "next";
import { requireActor } from "@/server/context";
import { listWorkItems, myWorkspace } from "@/server/services/work-items";
import { listEmployees } from "@/server/services/clients";
import { ButtonLink, Empty, PageHeader, Section, Tabs } from "@/components/ui";
import { WorkItemTable } from "@/components/work-item-bits";
import { todayIso } from "@/lib/format";

export const metadata: Metadata = { title: "Werk & verzoeken" };

const LISTS = [
  { key: "wacht_op_mij", label: "Wacht op mij" },
  { key: "ik_wacht_op", label: "Ik wacht op" },
  { key: "wacht_op_klant", label: "Wacht op klant" },
  { key: "verzoeken", label: "Alle open verzoeken" },
  { key: "toezeggingen", label: "Toezeggingen" },
  { key: "achterstallig", label: "Achterstallig" },
  { key: "geblokkeerd", label: "Geblokkeerd" },
  { key: "alle", label: "Alle open werk" },
  { key: "afgerond", label: "Afgerond" },
];

export default async function WorkPage({ searchParams }: { searchParams: Promise<{ lijst?: string }> }) {
  const actor = await requireActor();
  const { lijst = "wacht_op_mij" } = await searchParams;
  const tabs = [...LISTS, ...(actor.isManagement ? [{ key: "team", label: "Teamoverzicht" }] : [])];

  let body: React.ReactNode;
  if (lijst === "wacht_op_mij" || lijst === "ik_wacht_op") {
    const w = await myWorkspace(actor);
    const items = lijst === "wacht_op_mij" ? [...w.waitingOnMe] : w.iWaitOn;
    body = (
      <WorkItemTable
        items={items}
        show={lijst === "wacht_op_mij" ? ["client", "from", "status", "due"] : ["client", "to", "turn", "status", "due"]}
        empty={<Empty>{lijst === "wacht_op_mij" ? "Niemand wacht op je." : "Je wacht op niemand."}</Empty>}
      />
    );
  } else if (lijst === "team" && actor.isManagement) {
    // Teamoverzicht: waar loopt het vast, per medewerker. Geen ranglijst (PRODUCT-REQUIREMENTS 2.20).
    const [all, emps] = await Promise.all([listWorkItems(actor, { status: "open" }), listEmployees()]);
    const today = todayIso();
    body = (
      <div className="overflow-x-auto rounded-md border border-line bg-surface">
        <table className="w-full text-sm">
          <thead className="bg-surface-muted text-left text-xs text-muted">
            <tr>
              <th className="px-3 py-2 font-medium">Medewerker</th>
              <th className="px-3 py-2 text-right font-medium">Aan zet</th>
              <th className="px-3 py-2 text-right font-medium">Nog geen reactie</th>
              <th className="px-3 py-2 text-right font-medium">Te laat</th>
              <th className="px-3 py-2 text-right font-medium">Geblokkeerd</th>
            </tr>
          </thead>
          <tbody>
            {emps.map((e) => {
              const onTurn = all.filter((i) => i.turn.who === "medewerker" && i.turn.employeeId === e.id);
              return (
                <tr key={e.id} className="border-t border-line">
                  <td className="px-3 py-2">{e.name}</td>
                  <td className="tabular px-3 py-2 text-right">{onTurn.length}</td>
                  <td className="tabular px-3 py-2 text-right">{onTurn.filter((i) => i.responseStatus === "nieuw").length}</td>
                  <td className={`tabular px-3 py-2 text-right ${onTurn.some((i) => i.dueDate < today) ? "font-medium text-danger" : ""}`}>
                    {onTurn.filter((i) => i.dueDate < today).length}
                  </td>
                  <td className="tabular px-3 py-2 text-right">{onTurn.filter((i) => i.status === "geblokkeerd").length}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <p className="border-t border-line px-3 py-2 text-xs text-muted">
          Aan zet = open werkitems waarbij deze persoon de volgende stap moet zetten. Te laat = deadline voor vandaag.
        </p>
      </div>
    );
  } else {
    const items = await listWorkItems(actor, {
      status: lijst === "afgerond" ? "afgerond" : "open",
      view: ["achterstallig", "geblokkeerd", "verzoeken", "toezeggingen", "wacht_op_klant"].includes(lijst) ? lijst : undefined,
    });
    body = <WorkItemTable items={items} show={["client", "from", "to", "turn", "status", "due"]} empty={<Empty>Geen werk in deze lijst.</Empty>} />;
  }

  return (
    <div>
      <PageHeader title="Werk & verzoeken" actions={<ButtonLink href="/vastleggen?soort=werkitem" variant="primary">Nieuw werkitem</ButtonLink>}>
        <Tabs items={tabs.map((t) => ({ ...t, href: `/werk?lijst=${t.key}` }))} active={lijst} />
      </PageHeader>
      <Section>
        <div className="pt-4">{body}</div>
      </Section>
    </div>
  );
}
