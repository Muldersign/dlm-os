import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireActor } from "@/server/context";
import { getWorkItem } from "@/server/services/work-items";
import { listEmployees } from "@/server/services/clients";
import { Avatar, Badge } from "@/components/ui";
import { Due, KIND, StatusBadge, STATUS } from "@/components/work-item-bits";
import { formatDate, formatDateTime, formatMinutes } from "@/lib/format";
import { WorkItemActions } from "./work-item-actions";
import { CommentForm } from "./comment-form";

export async function generateMetadata({ params }: { params: Promise<{ number: string }> }): Promise<Metadata> {
  return { title: `#${(await params).number}` };
}

const EVENT_LABELS: Record<string, string> = {
  aangemaakt: "maakte dit aan",
  accepteren: "accepteerde",
  info_vragen: "vroeg om informatie",
  info_geleverd: "leverde informatie aan",
  deadline_voorstellen: "stelde een andere deadline voor",
  deadline_akkoord: "ging akkoord met de nieuwe deadline",
  deadline_afwijzen: "hield de oorspronkelijke deadline",
  afwijzen: "wees af",
  starten: "is gestart",
  opleveren: "leverde op ter controle",
  goedkeuren: "keurde goed",
  correcties_vragen: "vroeg om correcties",
  blokkeren: "meldde een blokkade",
  deblokkeren: "loste de blokkade op",
  wacht_op_klant: "wacht op de klant",
  afronden: "rondde af",
  annuleren: "annuleerde",
  heropenen: "heropende",
  deadline_gewijzigd: "wijzigde de deadline",
};

export default async function WorkItemPage({ params }: { params: Promise<{ number: string }> }) {
  const actor = await requireActor();
  const n = Number((await params).number);
  if (!Number.isInteger(n)) notFound();
  const [d, emps] = await Promise.all([getWorkItem(actor, n), listEmployees()]);
  if (!d) notFound();
  const { item, turn } = d;
  const closed = item.status === "afgerond" || item.status === "geannuleerd";
  const turnName =
    turn.who === "klant" ? "De klant" : turn.who === "medewerker" ? (emps.find((e) => e.id === turn.employeeId)?.name ?? "?") : null;
  const meOnTurn = turn.who === "medewerker" && turn.employeeId === actor.employeeId;

  // Ontvanger ziet het als "wacht op mij", aanvrager als "ik wacht op": dit is één record.
  return (
    <div className="grid lg:grid-cols-[1fr_320px]">
      <div className="min-w-0 border-r border-line bg-surface">
        <div className="border-b border-line px-4 py-3 md:px-6">
          <div className="mb-1 flex flex-wrap items-center gap-2 text-xs text-muted">
            <Link href="/werk" className="hover:underline">Werk</Link>
            <span>/</span>
            {item.clientId ? (
              <Link href={`/klanten/${item.clientId}`} className="hover:underline">{item.clientName}</Link>
            ) : (
              <span>Intern</span>
            )}
            <span>/</span>
            <span className="tabular">#{item.number}</span>
          </div>
          <h1 className="text-xl font-semibold">{item.title}</h1>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <Badge tone="brand">{KIND[item.kind]}</Badge>
            <StatusBadge status={item.status} responseStatus={item.responseStatus} />
            {item.priority === "blokkerend" && <Badge tone="danger">Blokkeert ander werk</Badge>}
            {item.priority === "hoog" && <Badge tone="warning">Hoge prioriteit</Badge>}
          </div>
        </div>

        {/* Wie is aan zet: het belangrijkste antwoord, groot bovenaan. */}
        {!closed && (
          <div className={`flex flex-wrap items-center gap-3 border-b border-line px-4 py-3 md:px-6 ${meOnTurn ? "bg-brand-soft" : "bg-surface-muted"}`}>
            <div className="text-sm" data-testid="aan-zet">
              <span className="text-muted">Aan zet: </span>
              <strong>{meOnTurn ? "Jij" : turnName}</strong>
              {"reason" in turn && <span className="text-muted"> · {turn.reason}</span>}
            </div>
          </div>
        )}

        <WorkItemActions
          number={item.number}
          version={item.version}
          kind={item.kind}
          actions={d.actions}
          employees={emps.map((e) => ({ id: e.id, name: e.name }))}
          hasClient={!!item.clientId}
          dueDate={item.dueDate}
          proposedDueDate={item.proposedDueDate}
          canEditDue={actor.isManagement || actor.employeeId === item.requesterId}
        />

        <div className="space-y-5 px-4 py-4 md:px-6">
          {item.blockedReason && (
            <div className="rounded-md bg-danger-soft px-3 py-2 text-sm text-danger">
              <strong>Geblokkeerd:</strong> {item.blockedReason}
            </div>
          )}
          {item.rejectionReason && item.responseStatus === "afgewezen" && (
            <div className="rounded-md bg-danger-soft px-3 py-2 text-sm text-danger">
              <strong>Afgewezen:</strong> {item.rejectionReason}
            </div>
          )}
          {item.proposedDueDate && (
            <div className="rounded-md bg-warning-soft px-3 py-2 text-sm text-warning">
              Voorgestelde nieuwe deadline: <strong>{formatDate(item.proposedDueDate)}</strong> (nu {formatDate(item.dueDate)})
            </div>
          )}
          {item.description && (
            <div>
              <h2 className="mb-1 text-xs font-semibold text-muted uppercase">Omschrijving</h2>
              <p className="text-sm whitespace-pre-wrap">{item.description}</p>
            </div>
          )}
          {item.expectedResult && (
            <div>
              <h2 className="mb-1 text-xs font-semibold text-muted uppercase">Gewenst resultaat</h2>
              <p className="text-sm whitespace-pre-wrap">{item.expectedResult}</p>
            </div>
          )}
          {item.deliveryProof && (
            <div>
              <h2 className="mb-1 text-xs font-semibold text-muted uppercase">Opleverbewijs</h2>
              <p className="text-sm break-words whitespace-pre-wrap">
                {/^https?:\/\//.test(item.deliveryProof) ? (
                  <a href={item.deliveryProof} target="_blank" rel="noreferrer" className="text-brand underline">
                    {item.deliveryProof}
                  </a>
                ) : (
                  item.deliveryProof
                )}
              </p>
            </div>
          )}

          {d.briefing && item.clientId && (
            <div className="rounded-md border border-line">
              <div className="flex items-center justify-between border-b border-line px-3 py-2">
                <h2 className="text-sm font-medium">Startklaar {item.serviceName ? `· ${item.serviceName}` : ""}</h2>
                <span className={`tabular text-sm ${d.briefing.ready ? "text-success" : "text-warning"}`}>
                  {d.briefing.done}/{d.briefing.total}
                </span>
              </div>
              <div className="px-3 py-2 text-sm">
                {d.briefing.ready ? (
                  <span className="text-success">Alle verplichte informatie is aanwezig.</span>
                ) : (
                  <>
                    <span className="text-muted">Ontbreekt: </span>
                    {d.briefing.missing.map((m) => m.label).join(", ")}
                  </>
                )}
                <Link href={`/klanten/${item.clientId}?tab=startklaar`} className="ml-2 text-brand underline">
                  Briefing openen
                </Link>
              </div>
            </div>
          )}

          {(d.dependsOn.length > 0 || d.dependents.length > 0) && (
            <div className="grid gap-4 sm:grid-cols-2">
              {d.dependsOn.length > 0 && (
                <div>
                  <h2 className="mb-1 text-xs font-semibold text-muted uppercase">Wacht op</h2>
                  {d.dependsOn.map((x) => (
                    <Link key={x.number} href={`/werk/${x.number}`} className="block text-sm hover:underline">
                      #{x.number} {x.title} <span className="text-muted">({STATUS[x.status].label})</span>
                    </Link>
                  ))}
                </div>
              )}
              {d.dependents.length > 0 && (
                <div>
                  <h2 className="mb-1 text-xs font-semibold text-muted uppercase">Blokkeert</h2>
                  {d.dependents.map((x) => (
                    <Link key={x.number} href={`/werk/${x.number}`} className="block text-sm hover:underline">
                      #{x.number} {x.title} <span className="text-muted">· {formatDate(x.dueDate)}</span>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          )}

          <div>
            <h2 className="mb-2 text-xs font-semibold text-muted uppercase">Historie en reacties</h2>
            <ol className="space-y-2">
              {[
                ...d.events.map((e) => ({ at: e.createdAt, kind: "event" as const, e })),
                ...d.comments.map((c) => ({ at: c.createdAt, kind: "comment" as const, c })),
              ]
                .sort((a, b) => +a.at - +b.at)
                .map((x) =>
                  x.kind === "event" ? (
                    <li key={x.e.id} className="text-xs text-muted">
                      <span className="text-ink">{x.e.actor ?? "Systeem"}</span> {EVENT_LABELS[x.e.type] ?? x.e.type}
                      {x.e.data && "voorgesteld" in x.e.data ? `: ${formatDate(String(x.e.data.voorgesteld))}` : ""}
                      {x.e.data && "verwacht" in x.e.data ? ` (verwacht klaar ${formatDate(String(x.e.data.verwacht))})` : ""}
                      {x.e.data && "ontbrekend" in x.e.data ? ` (ontbrak nog: ${(x.e.data.ontbrekend as string[]).join(", ")})` : ""}
                      {" · "}
                      {formatDateTime(x.e.createdAt)}
                    </li>
                  ) : (
                    <li key={x.c.id} className="flex gap-2">
                      <Avatar initials={x.c.initials} title={x.c.author} />
                      <div className="min-w-0 flex-1 rounded-md bg-surface-muted px-3 py-2">
                        <div className="text-xs text-muted">
                          {x.c.author} · {formatDateTime(x.c.createdAt)}
                        </div>
                        <p className="text-sm whitespace-pre-wrap">{x.c.body}</p>
                      </div>
                    </li>
                  ),
                )}
            </ol>
            <CommentForm number={item.number} />
          </div>
        </div>
      </div>

      <aside className="space-y-4 px-4 py-4 text-sm md:px-6">
        <dl className="grid grid-cols-[110px_1fr] gap-y-2">
          <dt className="text-muted">Aanvrager</dt>
          <dd className="flex items-center gap-1.5"><Avatar initials={item.requesterInitials} />{item.requesterName}</dd>
          <dt className="text-muted">Verantwoordelijk</dt>
          <dd className="flex items-center gap-1.5"><Avatar initials={item.assigneeInitials} />{item.assigneeName}</dd>
          <dt className="text-muted">Deadline</dt>
          <dd><Due date={item.dueDate} closed={closed} /></dd>
          {item.responseDue && (
            <>
              <dt className="text-muted">Reactie voor</dt>
              <dd>{formatDate(item.responseDue)}</dd>
            </>
          )}
          {item.expectedDoneOn && (
            <>
              <dt className="text-muted">Verwacht klaar</dt>
              <dd>{formatDate(item.expectedDoneOn)}</dd>
            </>
          )}
          <dt className="text-muted">Klant</dt>
          <dd>{item.clientId ? <Link href={`/klanten/${item.clientId}`} className="hover:underline">{item.clientName}</Link> : "Intern"}</dd>
          {item.serviceName && (
            <>
              <dt className="text-muted">Dienst</dt>
              <dd>{item.serviceName}</dd>
            </>
          )}
          {item.estimateMinutes && (
            <>
              <dt className="text-muted">Inschatting</dt>
              <dd>{formatMinutes(item.estimateMinutes)}</dd>
            </>
          )}
          <dt className="text-muted">Besteed</dt>
          <dd>{d.loggedMinutes ? formatMinutes(d.loggedMinutes) : "-"}</dd>
          <dt className="text-muted">Aangemaakt</dt>
          <dd>{formatDateTime(item.createdAt)}</dd>
          {item.sourceCommunicationId && item.clientId && (
            <>
              <dt className="text-muted">Bron</dt>
              <dd>
                <Link href={`/klanten/${item.clientId}?tab=communicatie#c-${item.sourceCommunicationId}`} className="text-brand underline">
                  Oorspronkelijk bericht
                </Link>
              </dd>
            </>
          )}
        </dl>
        {d.logs.length > 0 && (
          <div>
            <h2 className="mb-1 text-xs font-semibold text-muted uppercase">Vastgelegd werk</h2>
            <ul className="space-y-1">
              {d.logs.map((l) => (
                <li key={l.id} className="text-xs">
                  {l.who.split(" ")[0]} · {formatDate(l.performedOn)} · {formatMinutes(l.minutes) || "geen tijd"}
                </li>
              ))}
            </ul>
          </div>
        )}
      </aside>
    </div>
  );
}
