import type { Metadata } from "next";
import Link from "next/link";
import { requireActor } from "@/server/context";
import { CLIENT_STATUS_LABELS, listClients, listEmployees } from "@/server/services/clients";
import { Badge, ButtonLink, Empty, inputCls, PageHeader, Section } from "@/components/ui";
import { formatDate } from "@/lib/format";

export const metadata: Metadata = { title: "Klanten" };

const statusTone = { prospect: "neutral", onboarding: "info", actief: "success", gepauzeerd: "warning", opgezegd: "off", oud_klant: "off" } as const;

export default async function ClientsPage({ searchParams }: { searchParams: Promise<{ q?: string; status?: string; pm?: string; filter?: string }> }) {
  const actor = await requireActor();
  const sp = await searchParams;
  const [rows, emps] = await Promise.all([
    listClients(actor, { q: sp.q, status: sp.status || undefined, owner: sp.pm || undefined, mine: sp.filter === "mijn" }),
    listEmployees(),
  ]);

  return (
    <div>
      <PageHeader title="Klanten" actions={<ButtonLink href="/klanten/nieuw" variant="primary">Nieuwe klant</ButtonLink>}>
        <form className="flex flex-wrap items-end gap-2 pb-3" role="search">
          <input name="q" defaultValue={sp.q} placeholder="Zoek op naam of afkorting" aria-label="Zoek klant" className={`${inputCls} max-w-64`} />
          <select name="status" defaultValue={sp.status ?? ""} aria-label="Status" className={`${inputCls} w-40`}>
            <option value="">Alle statussen</option>
            {Object.entries(CLIENT_STATUS_LABELS).map(([k, v]) => (
              <option key={k} value={k}>{v}</option>
            ))}
          </select>
          <select name="pm" defaultValue={sp.pm ?? ""} aria-label="Projectmanager" className={`${inputCls} w-48`}>
            <option value="">Alle projectmanagers</option>
            {emps.map((e) => (
              <option key={e.id} value={e.id}>{e.name}</option>
            ))}
          </select>
          <label className="flex h-8 items-center gap-1.5 text-sm">
            <input type="checkbox" name="filter" value="mijn" defaultChecked={sp.filter === "mijn"} /> Alleen mijn klanten
          </label>
          <button className="h-8 rounded-md border border-line-strong px-3 text-sm hover:bg-surface-muted">Filteren</button>
        </form>
      </PageHeader>
      <Section>
        <div className="pt-4">
          {rows.length ? (
            <div className="overflow-x-auto rounded-md border border-line bg-surface">
              <table className="w-full text-sm">
                <thead className="bg-surface-muted text-left text-xs text-muted">
                  <tr>
                    <th className="px-3 py-2 font-medium">Klant</th>
                    <th className="px-3 py-2 font-medium">Status</th>
                    <th className="px-3 py-2 font-medium">Projectmanager</th>
                    <th className="px-3 py-2 font-medium">Diensten</th>
                    <th className="px-3 py-2 text-right font-medium">Open</th>
                    <th className="px-3 py-2 font-medium">Volgende deadline</th>
                    <th className="px-3 py-2 font-medium">Laatste werk</th>
                    <th className="px-3 py-2 font-medium">Volgende update</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((c) => (
                    <tr key={c.id} className="border-t border-line hover:bg-surface-muted/60">
                      <td className="px-3 py-2">
                        <Link href={`/klanten/${c.id}`} className="font-medium hover:underline">{c.name}</Link>
                        <span className="ml-2 text-xs text-muted">{c.shortCode}</span>
                      </td>
                      <td className="px-3 py-2"><Badge tone={statusTone[c.status]}>{CLIENT_STATUS_LABELS[c.status]}</Badge></td>
                      <td className="px-3 py-2 whitespace-nowrap">{c.pmName ?? <span className="text-danger">Geen</span>}</td>
                      <td className="max-w-64 truncate px-3 py-2 text-muted" title={c.services.join(", ")}>{c.services.join(", ") || "-"}</td>
                      <td className="tabular px-3 py-2 text-right">
                        {c.openItems}
                        {c.overdueItems > 0 && <span className="ml-1 text-danger">({c.overdueItems} te laat)</span>}
                        {c.blockedItems > 0 && <span className="ml-1 text-danger">({c.blockedItems} geblokkeerd)</span>}
                      </td>
                      <td className="px-3 py-2 whitespace-nowrap">{formatDate(c.nextDeadline) || "-"}</td>
                      <td className="px-3 py-2 whitespace-nowrap text-muted">{formatDate(c.lastWork) || "-"}</td>
                      <td className="px-3 py-2 whitespace-nowrap">{formatDate(c.nextUpdateDue) || <span className="text-muted">niet gepland</span>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <Empty action={<ButtonLink href="/klanten/nieuw">Klant toevoegen</ButtonLink>}>Geen klanten gevonden.</Empty>
          )}
        </div>
      </Section>
    </div>
  );
}
