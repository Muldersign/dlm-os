import Link from "next/link";
import type { listWorkLogs } from "@/server/services/worklog";
import { Avatar, Badge, Empty } from "./ui";
import { formatDate, formatMinutes } from "@/lib/format";

export function WorkLogTable({ rows, showClient }: { rows: Awaited<ReturnType<typeof listWorkLogs>>; showClient?: boolean }) {
  if (!rows.length) return <Empty>Nog geen werk vastgelegd.</Empty>;
  const total = rows.reduce((s, r) => s + (r.minutes ?? 0), 0);
  return (
    <div className="overflow-x-auto rounded-md border border-line bg-surface">
      <table className="w-full text-sm">
        <thead className="bg-surface-muted text-left text-xs text-muted">
          <tr>
            <th className="px-3 py-2 font-medium">Datum</th>
            {showClient && <th className="px-3 py-2 font-medium">Klant</th>}
            <th className="px-3 py-2 font-medium">Wat</th>
            <th className="px-3 py-2 font-medium">Wie</th>
            <th className="px-3 py-2 text-right font-medium">Tijd</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id} className="border-t border-line">
              <td className="px-3 py-2 whitespace-nowrap">{formatDate(r.performedOn)}</td>
              {showClient && (
                <td className="px-3 py-2 whitespace-nowrap">
                  <Link href={`/klanten/${r.clientId}`} className="hover:underline">{r.clientName}</Link>
                </td>
              )}
              <td className="px-3 py-2">
                {r.description}
                {r.workItemNumber && (
                  <Link href={`/werk/${r.workItemNumber}`} className="ml-2 text-xs text-muted hover:underline">#{r.workItemNumber}</Link>
                )}
                {r.isExtraWork && <Badge tone="warning" className="ml-2">Meerwerk</Badge>}
              </td>
              <td className="px-3 py-2 whitespace-nowrap">
                <span className="inline-flex items-center gap-1.5"><Avatar initials={r.employeeName.split(" ").map((p) => p[0]).join("").slice(0, 2)} title={r.employeeName} size={18} />{r.employeeName.split(" ")[0]}</span>
              </td>
              <td className="tabular px-3 py-2 text-right whitespace-nowrap">{formatMinutes(r.minutes) || "-"}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr className="border-t border-line bg-surface-muted text-xs">
            <td colSpan={showClient ? 4 : 3} className="px-3 py-2 text-muted">{rows.length} regels</td>
            <td className="tabular px-3 py-2 text-right font-medium">{formatMinutes(total) || "-"}</td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
}
