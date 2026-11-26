import Link from "next/link";
import type { ResponseStatus, Turn, WorkItemKind, WorkItemStatus } from "@/domain/work-items/rules";
import { dueInfo, todayIso } from "@/lib/format";
import { Avatar, Badge } from "./ui";

export const STATUS: Record<WorkItemStatus, { label: string; tone: "neutral" | "info" | "warning" | "danger" | "success" | "off" }> = {
  concept: { label: "Concept", tone: "neutral" },
  niet_ingepland: { label: "Nog niet ingepland", tone: "neutral" },
  ingepland: { label: "Ingepland", tone: "neutral" },
  in_uitvoering: { label: "In uitvoering", tone: "info" },
  wacht_op_collega: { label: "Wacht op collega", tone: "warning" },
  wacht_op_klant: { label: "Wacht op klant", tone: "warning" },
  interne_controle: { label: "Interne controle", tone: "info" },
  wacht_op_akkoord: { label: "Wacht op akkoord", tone: "warning" },
  correcties_vereist: { label: "Correcties vereist", tone: "danger" },
  geblokkeerd: { label: "Geblokkeerd", tone: "danger" },
  afgerond: { label: "Afgerond", tone: "success" },
  geannuleerd: { label: "Geannuleerd", tone: "off" },
};

export const RESPONSE: Record<ResponseStatus, { label: string; tone: "neutral" | "info" | "warning" | "danger" | "success" }> = {
  nieuw: { label: "Nieuw, wacht op reactie", tone: "warning" },
  geaccepteerd: { label: "Geaccepteerd", tone: "success" },
  info_gevraagd: { label: "Info gevraagd", tone: "warning" },
  deadline_voorgesteld: { label: "Andere deadline voorgesteld", tone: "warning" },
  afgewezen: { label: "Afgewezen", tone: "danger" },
};

export const KIND: Record<WorkItemKind, string> = {
  taak: "Taak",
  verzoek: "Verzoek",
  overdracht: "Overdracht",
  toezegging: "Toezegging",
  klantverzoek: "Klantverzoek",
};

export function StatusBadge({ status, responseStatus }: { status: WorkItemStatus; responseStatus?: ResponseStatus | null }) {
  if (responseStatus && responseStatus !== "geaccepteerd" && status !== "afgerond" && status !== "geannuleerd") {
    const r = RESPONSE[responseStatus];
    return <Badge tone={r.tone}>{r.label}</Badge>;
  }
  const s = STATUS[status];
  return <Badge tone={s.tone}>{s.label}</Badge>;
}

export function Due({ date, closed }: { date: string; closed?: boolean }) {
  const d = dueInfo(date, todayIso());
  const cls = closed ? "text-muted" : d.tone === "danger" ? "text-danger font-medium" : d.tone === "warning" ? "text-warning font-medium" : "text-ink";
  return <span className={`tabular text-sm whitespace-nowrap ${cls}`}>{d.label}</span>;
}

export function TurnLabel({ turn, names }: { turn: Turn; names: Record<string, { name: string; initials: string }> }) {
  if (turn.who === "klant") return <Badge tone="warning">Klant</Badge>;
  if (turn.who === "niemand") return <span className="text-sm text-muted">-</span>;
  const p = names[turn.employeeId];
  return (
    <span className="inline-flex items-center gap-1.5 text-sm">
      {p && <Avatar initials={p.initials} title={p.name} size={20} />}
      <span>{p?.name.split(" ")[0] ?? "?"}</span>
    </span>
  );
}

export type ListItem = {
  id: string;
  number: number;
  kind: WorkItemKind;
  title: string;
  status: WorkItemStatus;
  responseStatus: ResponseStatus | null;
  dueDate: string;
  clientId: string | null;
  clientName: string | null;
  requesterId: string;
  requesterName: string;
  requesterInitials: string;
  assigneeId: string;
  assigneeName: string;
  assigneeInitials: string;
  turn: Turn;
  priority: string;
  version: number;
};

/** Compacte werkitemtabel. `show` bepaalt welke kolommen relevant zijn. */
export function WorkItemTable({
  items,
  show = ["client", "turn", "status", "due"],
  empty,
}: {
  items: ListItem[];
  show?: ("client" | "from" | "to" | "turn" | "status" | "due")[];
  empty?: React.ReactNode;
}) {
  if (!items.length) return <>{empty ?? null}</>;
  const names: Record<string, { name: string; initials: string }> = {};
  for (const i of items) {
    names[i.requesterId] = { name: i.requesterName, initials: i.requesterInitials };
    names[i.assigneeId] = { name: i.assigneeName, initials: i.assigneeInitials };
  }
  return (
    <div className="overflow-x-auto rounded-md border border-line bg-surface">
      <table className="w-full text-sm">
        <thead className="bg-surface-muted text-left text-xs text-muted">
          <tr>
            <th className="w-[1%] px-3 py-2 font-medium">#</th>
            <th className="px-3 py-2 font-medium">Wat</th>
            {show.includes("client") && <th className="px-3 py-2 font-medium">Klant</th>}
            {show.includes("from") && <th className="px-3 py-2 font-medium">Van</th>}
            {show.includes("to") && <th className="px-3 py-2 font-medium">Voor</th>}
            {show.includes("turn") && <th className="px-3 py-2 font-medium">Aan zet</th>}
            {show.includes("status") && <th className="px-3 py-2 font-medium">Status</th>}
            {show.includes("due") && <th className="px-3 py-2 font-medium">Deadline</th>}
          </tr>
        </thead>
        <tbody>
          {items.map((i) => {
            const closed = i.status === "afgerond" || i.status === "geannuleerd";
            return (
              <tr key={i.id} className="border-t border-line hover:bg-surface-muted/60">
                <td className="tabular px-3 py-2 text-muted">{i.number}</td>
                <td className="px-3 py-2">
                  <Link href={`/werk/${i.number}`} className="font-medium hover:underline">
                    {i.title}
                  </Link>
                  {i.kind !== "taak" && <span className="ml-2 text-xs text-muted">{KIND[i.kind]}</span>}
                  {i.priority === "blokkerend" && <Badge tone="danger" className="ml-2">Blokkeert</Badge>}
                </td>
                {show.includes("client") && (
                  <td className="px-3 py-2 whitespace-nowrap">
                    {i.clientId ? (
                      <Link href={`/klanten/${i.clientId}`} className="text-muted hover:text-ink hover:underline">
                        {i.clientName}
                      </Link>
                    ) : (
                      <span className="text-muted">Intern</span>
                    )}
                  </td>
                )}
                {show.includes("from") && <td className="px-3 py-2 whitespace-nowrap">{i.requesterName.split(" ")[0]}</td>}
                {show.includes("to") && <td className="px-3 py-2 whitespace-nowrap">{i.assigneeName.split(" ")[0]}</td>}
                {show.includes("turn") && (
                  <td className="px-3 py-2 whitespace-nowrap">
                    <TurnLabel turn={i.turn} names={names} />
                  </td>
                )}
                {show.includes("status") && (
                  <td className="px-3 py-2">
                    <StatusBadge status={i.status} responseStatus={i.responseStatus} />
                  </td>
                )}
                {show.includes("due") && (
                  <td className="px-3 py-2">
                    <Due date={i.dueDate} closed={closed} />
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
