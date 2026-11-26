import type { Metadata } from "next";
import Link from "next/link";
import { requireActor } from "@/server/context";
import { myWorkspace } from "@/server/services/work-items";
import { listClients } from "@/server/services/clients";
import { listWorkLogs } from "@/server/services/worklog";
import { ButtonLink, Empty, Section } from "@/components/ui";
import { WorkItemTable } from "@/components/work-item-bits";
import { formatDate, formatMinutes } from "@/lib/format";
import { RespondInline } from "./werk/respond-inline";

export const metadata: Metadata = { title: "Mijn werkplek" };

const DAYS = ["zondag", "maandag", "dinsdag", "woensdag", "donderdag", "vrijdag", "zaterdag"];
const MONTHS = ["januari", "februari", "maart", "april", "mei", "juni", "juli", "augustus", "september", "oktober", "november", "december"];

export default async function Workspace() {
  const actor = await requireActor();
  const [w, myClients, recentLogs] = await Promise.all([
    myWorkspace(actor),
    listClients(actor, { mine: true }),
    listWorkLogs(actor, { employeeId: actor.employeeId, limit: 5 }),
  ]);
  const d = new Date(w.today + "T12:00:00Z");
  const dateLabel = `${DAYS[d.getUTCDay()]} ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`;

  return (
    <div>
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-line bg-surface px-4 py-3 md:px-6">
        <h1 className="text-xl font-semibold">Mijn werkplek</h1>
        <span className="text-sm text-muted first-letter:uppercase">{dateLabel}</span>
      </div>

      {/* Tellers: klikbaar naar de lijst (PRODUCT-REQUIREMENTS 2.1) */}
      <div className="grid grid-cols-2 border-b border-line bg-surface sm:grid-cols-4">
        {[
          { label: "Te laat", n: w.overdue.length, href: "#te-laat", tone: w.overdue.length ? "text-danger" : "" },
          { label: "Wacht op mij", n: w.waitingOnMe.length, href: "#wacht-op-mij", tone: w.waitingOnMe.length ? "text-brand" : "" },
          { label: "Ik wacht op", n: w.iWaitOn.length, href: "#ik-wacht-op", tone: "" },
          { label: "Wacht op klant", n: w.waitingOnClient.length, href: "#wacht-op-klant", tone: "" },
        ].map((k) => (
          <a key={k.label} href={k.href} className="border-r border-line px-4 py-3 last:border-r-0 hover:bg-surface-muted md:px-6">
            <div className="text-xs text-muted">{k.label}</div>
            <div className={`tabular text-xl font-semibold ${k.tone}`}>{k.n}</div>
          </a>
        ))}
      </div>

      <div className="grid xl:grid-cols-[1fr_340px]">
        <div className="min-w-0">
          {w.overdue.length > 0 && (
            <Section id="te-laat" title={<span className="text-danger">Te laat</span>}>
              <WorkItemTable items={w.overdue} show={["client", "from", "status", "due"]} />
            </Section>
          )}

          <Section id="wacht-op-mij" title="Wacht op mij">
            {w.waitingOnMe.length ? (
              <div className="overflow-hidden rounded-md border border-line bg-surface">
                {w.waitingOnMe.map((i) => (
                  <RespondInline key={i.id} item={i} />
                ))}
              </div>
            ) : (
              <Empty>Niemand wacht op je. Mooi.</Empty>
            )}
          </Section>

          <Section title="Vandaag">
            <WorkItemTable items={w.todayItems} show={["client", "from", "status", "due"]} empty={<Empty>Niets met deadline vandaag.</Empty>} />
          </Section>

          <Section title="Deze week">
            <WorkItemTable items={w.thisWeek} show={["client", "from", "status", "due"]} empty={<Empty>Niets meer deze week.</Empty>} />
          </Section>

          {w.later.length > 0 && (
            <Section title="Later">
              <WorkItemTable items={w.later} show={["client", "from", "status", "due"]} />
            </Section>
          )}

          <Section id="ik-wacht-op" title="Ik wacht op">
            <WorkItemTable items={w.iWaitOn} show={["client", "turn", "status", "due"]} empty={<Empty>Je wacht op niemand.</Empty>} />
          </Section>

          <Section id="wacht-op-klant" title="Wacht op klant">
            <WorkItemTable items={w.waitingOnClient} show={["client", "to", "status", "due"]} empty={<Empty>Geen werk dat op een klant wacht.</Empty>} />
          </Section>
        </div>

        <aside className="border-l border-line bg-surface">
          <Section title="Mijn klanten" actions={<Link href="/klanten?filter=mijn" className="text-xs text-muted hover:underline">Alle</Link>}>
            {myClients.length ? (
              <ul className="divide-y divide-line">
                {myClients.map((c) => (
                  <li key={c.id} className="flex items-center justify-between gap-2 py-1.5">
                    <Link href={`/klanten/${c.id}`} className="truncate text-sm hover:underline">
                      {c.name}
                    </Link>
                    <span className="flex shrink-0 gap-2 text-xs text-muted">
                      {c.overdueItems > 0 && <span className="text-danger">{c.overdueItems} te laat</span>}
                      <span className="tabular">{c.openItems} open</span>
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <Empty>Je zit nog in geen enkel klantteam.</Empty>
            )}
          </Section>
          <Section title="Laatst vastgelegd" actions={<ButtonLink href="/vastleggen?soort=werklog" className="h-7 px-2 text-xs">Werk vastleggen</ButtonLink>}>
            {recentLogs.length ? (
              <ul className="space-y-2 text-sm">
                {recentLogs.map((l) => (
                  <li key={l.id}>
                    <div className="truncate">{l.description}</div>
                    <div className="text-xs text-muted">
                      {l.clientName} · {formatDate(l.performedOn)} {l.minutes ? `· ${formatMinutes(l.minutes)}` : ""}
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <Empty>Nog niets vastgelegd.</Empty>
            )}
          </Section>
        </aside>
      </div>
    </div>
  );
}
