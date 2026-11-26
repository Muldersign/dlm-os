import type { Metadata } from "next";
import Link from "next/link";
import { requireActor } from "@/server/context";
import { listNotifications } from "@/server/services/notifications";
import { Badge, Empty, PageHeader, Section, Tabs } from "@/components/ui";
import { formatDateTime } from "@/lib/format";
import { InboxRowActions, MarkAllRead } from "./inbox-actions";

export const metadata: Metadata = { title: "Inbox" };

export default async function InboxPage({ searchParams }: { searchParams: Promise<{ map?: string }> }) {
  const actor = await requireActor();
  const { map = "actie" } = await searchParams;
  const all = await listNotifications(actor, { archived: map === "archief" });
  const list = map === "actie" ? all.filter((n) => n.requiresAction) : map === "info" ? all.filter((n) => !n.requiresAction) : all;

  return (
    <div>
      <PageHeader title="Inbox" actions={<MarkAllRead />}>
        <Tabs
          active={map}
          items={[
            { key: "actie", label: "Actie vereist", href: "/inbox?map=actie", count: all.filter((n) => n.requiresAction && !n.readAt).length },
            { key: "info", label: "Ter info", href: "/inbox?map=info", count: all.filter((n) => !n.requiresAction && !n.readAt).length },
            { key: "archief", label: "Archief", href: "/inbox?map=archief" },
          ]}
        />
      </PageHeader>
      <Section>
        <div className="pt-4">
          {list.length ? (
            <ul className="divide-y divide-line rounded-md border border-line bg-surface">
              {list.map((n) => (
                <li key={n.id} className={`flex items-start gap-3 px-3 py-2 ${n.readAt ? "" : "bg-brand-soft/40"}`}>
                  <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${n.readAt ? "bg-transparent" : "bg-brand"}`} aria-label={n.readAt ? undefined : "Ongelezen"} />
                  <div className="min-w-0 flex-1">
                    <Link href={n.href} className="text-sm font-medium hover:underline">{n.title}</Link>
                    {n.body && <p className="line-clamp-3 text-sm whitespace-pre-wrap text-muted">{n.body}</p>}
                    <div className="mt-0.5 flex items-center gap-2 text-xs text-muted">
                      {n.requiresAction && <Badge tone="brand">Actie</Badge>}
                      {formatDateTime(n.createdAt)}
                    </div>
                  </div>
                  {map !== "archief" && <InboxRowActions id={n.id} read={!!n.readAt} />}
                </li>
              ))}
            </ul>
          ) : (
            <Empty>{map === "actie" ? "Geen meldingen die een actie vragen." : "Niets hier."}</Empty>
          )}
          <p className="mt-3 text-xs text-muted">Informatieve meldingen komen ook in de dagelijkse samenvatting. Je krijgt geen melding over je eigen handelingen.</p>
        </div>
      </Section>
    </div>
  );
}
