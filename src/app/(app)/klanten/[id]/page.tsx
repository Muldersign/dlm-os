import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireActor } from "@/server/context";
import {
  BASIC_LABELS,
  CLIENT_STATUS_LABELS,
  clientTimeline,
  getClient,
  getClientFields,
  getFieldHistory,
  listAgreements,
  listEmployees,
  listServiceTypes,
  readiness,
} from "@/server/services/clients";
import { listWorkItems } from "@/server/services/work-items";
import { COMM_KIND_LABELS, listCommunications, listWorkLogs } from "@/server/services/worklog";
import { Avatar, Badge, ButtonLink, Empty, Section, Tabs } from "@/components/ui";
import { WorkItemTable } from "@/components/work-item-bits";
import { formatDate, formatDateTime, formatMinutes } from "@/lib/format";
import { WorkLogTable } from "@/components/work-log-table";
import { AgreementForm, BasicsEditor, ContactsPanel, FieldEditor, ProcessedToggle, ServicesPanel, TeamPanel } from "./client-panels";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const actor = await requireActor();
  const d = await getClient(actor, (await params).id).catch(() => null);
  return { title: d?.client.name ?? "Klant" };
}

const ROLE_LABEL = { projectmanager: "Projectmanager", accountmanager: "Accountmanager", specialist: "Specialist", vervanger: "Vervanger" } as const;
const SERVICE_STATUS = { gepland: "Gepland", actief: "Actief", gepauzeerd: "Gepauzeerd", opgeleverd: "Opgeleverd", beeindigd: "Beëindigd" } as const;

export default async function ClientPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ tab?: string }> }) {
  const actor = await requireActor();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const { tab = "overzicht" } = await searchParams;
  const d = await getClient(actor, id);
  if (!d) notFound();
  const { client, team, services, pm } = d;
  const [fields, openItems, emps] = await Promise.all([getClientFields(actor, id), listWorkItems(actor, { clientId: id }), listEmployees()]);

  const activeServices = services.filter((s) => s.status === "gepland" || s.status === "actief");
  const readinessPerService = services.map((s) => ({ s, r: readiness(fields, s.serviceTypeId) }));
  const missingAny = readinessPerService.filter((x) => (x.s.status === "gepland" || x.s.status === "actief") && !x.r.ready);
  const onTurnCounts = new Map<string, { name: string; n: number }>();
  for (const i of openItems) {
    const key = i.turn.who === "klant" ? "klant" : i.turn.who === "medewerker" ? i.turn.employeeId : null;
    if (!key) continue;
    const name = key === "klant" ? "Klant" : (emps.find((e) => e.id === key)?.name.split(" ")[0] ?? "?");
    onTurnCounts.set(key, { name, n: (onTurnCounts.get(key)?.n ?? 0) + 1 });
  }
  const blocked = openItems.filter((i) => i.status === "geblokkeerd" || i.status === "wacht_op_klant");

  const tabs = [
    { key: "overzicht", label: "Overzicht" },
    { key: "klantkaart", label: "Klantkaart" },
    { key: "startklaar", label: "Briefing & startklaar", count: missingAny.length },
    { key: "werk", label: "Werk", count: openItems.length },
    { key: "afspraken", label: "Afspraken" },
    { key: "communicatie", label: "Communicatie" },
    { key: "werklog", label: "Werklog" },
    { key: "historie", label: "Historie" },
  ];
  const empOptions = emps.map((e) => ({ id: e.id, name: e.name }));

  return (
    <div>
      <div className="border-b border-line bg-surface px-4 pt-3 md:px-6">
        <div className="mb-1 text-xs text-muted">
          <Link href="/klanten" className="hover:underline">Klanten</Link> / {client.shortCode}
        </div>
        <div className="flex flex-wrap items-start justify-between gap-2 pb-2">
          <div>
            <h1 className="text-xl font-semibold">{client.name}</h1>
            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
              <Badge tone={client.status === "actief" ? "success" : client.status === "onboarding" ? "info" : "neutral"}>{CLIENT_STATUS_LABELS[client.status]}</Badge>
              <span>PM {pm ? pm.name : <span className="text-danger">ontbreekt</span>}</span>
              {activeServices.length > 0 && <span>{activeServices.map((s) => s.name).join(" · ")}</span>}
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <ButtonLink href={`/vastleggen?soort=communicatie&klant=${id}`}>Bericht vastleggen</ButtonLink>
            <ButtonLink href={`/vastleggen?soort=werklog&klant=${id}`}>Werk vastleggen</ButtonLink>
            <ButtonLink href={`/vastleggen?soort=werkitem&klant=${id}`} variant="primary">Nieuw werkitem</ButtonLink>
          </div>
        </div>
        <Tabs items={tabs.map((t) => ({ ...t, href: `/klanten/${id}?tab=${t.key}` }))} active={tab} />
      </div>

      {tab === "overzicht" && (
        <div className="grid xl:grid-cols-[1fr_320px]">
          <div className="min-w-0">
            <div className="flex flex-wrap gap-x-6 gap-y-2 border-b border-line bg-surface px-4 py-3 text-sm md:px-6">
              <div>
                <span className="text-muted">Aan zet: </span>
                {onTurnCounts.size ? (
                  [...onTurnCounts.values()].map((v) => `${v.name} (${v.n})`).join(" · ")
                ) : (
                  <span className="text-muted">niemand, geen open werk</span>
                )}
              </div>
              <div>
                <span className="text-muted">Volgende klantupdate: </span>
                {client.nextUpdateDue ? formatDate(client.nextUpdateDue) : <span className="text-warning">niet gepland</span>}
              </div>
            </div>
            {(blocked.length > 0 || missingAny.length > 0) && (
              <Section title="Waar wachten we op">
                <ul className="space-y-1 text-sm">
                  {blocked.map((b) => (
                    <li key={b.id}>
                      <Link href={`/werk/${b.number}`} className="text-danger hover:underline">
                        {b.status === "geblokkeerd" ? "Geblokkeerd" : "Wacht op klant"}: {b.title}
                      </Link>
                    </li>
                  ))}
                  {missingAny.map(({ s, r }) => (
                    <li key={s.id}>
                      <Link href={`/klanten/${id}?tab=startklaar#dienst-${s.id}`} className="text-warning hover:underline">
                        {s.name} nog niet startklaar ({r.done}/{r.total}): {r.missing.map((m) => m.label).join(", ")}
                      </Link>
                    </li>
                  ))}
                </ul>
              </Section>
            )}
            <Section title="Diensten">
              <ServicesPanel
                clientId={id}
                canEdit={d.canEdit}
                services={readinessPerService.map(({ s, r }) => ({ id: s.id, name: s.name, status: s.status, statusLabel: SERVICE_STATUS[s.status], startsOn: s.startsOn, ready: r.ready, done: r.done, total: r.total, specialists: team.filter((t) => t.serviceId === s.id).map((t) => t.name) }))}
                serviceTypes={(await listServiceTypes()).map((t) => ({ id: t.id, name: t.name }))}
                employees={empOptions}
              />
            </Section>
            <Section title="Open werk" actions={<Link href={`/klanten/${id}?tab=werk`} className="text-xs text-muted hover:underline">Alles</Link>}>
              <WorkItemTable items={openItems.slice(0, 10)} show={["to", "turn", "status", "due"]} empty={<Empty>Geen open werk.</Empty>} />
            </Section>
          </div>
          <aside className="border-l border-line bg-surface">
            <Section title="Klantteam">
              <TeamPanel
                clientId={id}
                canEdit={d.canEditTeam}
                canChangePm={actor.isManagement}
                members={team.map((t) => ({ id: t.id, name: t.name, initials: t.initials, role: t.role, roleLabel: ROLE_LABEL[t.role], service: services.find((s) => s.id === t.serviceId)?.name ?? null }))}
                employees={empOptions}
                services={services.map((s) => ({ id: s.id, name: s.name }))}
              />
            </Section>
            <Section title="Contactpersonen">
              <ContactsPanel clientId={id} canEdit={d.canEdit} contacts={d.contacts.map((c) => ({ id: c.id, name: c.name, role: c.role, email: c.email, phone: c.phone, preferredChannel: c.preferredChannel, isPrimary: c.isPrimary }))} />
            </Section>
            <Section title="Recent">
              <ul className="space-y-2 text-sm">
                {(await clientTimeline(actor, id, 8)).map((e) => (
                  <li key={e.id}>
                    <div className="line-clamp-2">{e.title}</div>
                    <div className="text-xs text-muted">
                      {e.type === "werk" ? "Werk" : e.type === "communicatie" ? "Communicatie" : "Wijziging"} · {e.who} · {formatDateTime(e.at)}
                    </div>
                  </li>
                ))}
              </ul>
            </Section>
          </aside>
        </div>
      )}

      {tab === "klantkaart" && (
        <div className="max-w-4xl">
          <Section title="Gegevens">
            <BasicsEditor
              clientId={id}
              version={client.version}
              canEdit={d.canEdit}
              rows={(Object.keys(BASIC_LABELS) as (keyof typeof BASIC_LABELS)[]).map((k) => ({
                key: k,
                label: BASIC_LABELS[k],
                value: (client[k] as string | null) ?? null,
                type: k === "status" ? "status" : k === "nextUpdateDue" ? "date" : k === "website" || k === "driveFolderUrl" ? "url" : k === "particulars" || k === "address" ? "textarea" : "text",
              }))}
              statusOptions={Object.entries(CLIENT_STATUS_LABELS).map(([value, label]) => ({ value, label }))}
            />
          </Section>
          {groupBy(fields.filter((f) => f.scope === "klantkaart"), (f) => f.section).map(([section, list]) => (
            <Section key={section} title={section}>
              <div className="divide-y divide-line rounded-md border border-line bg-surface">
                {list.map((f) => (
                  <FieldEditor key={f.definitionId} clientId={id} field={{ ...f, updatedAt: f.updatedAt?.toISOString() ?? null }} canEdit={d.canEdit} />
                ))}
              </div>
            </Section>
          ))}
        </div>
      )}

      {tab === "startklaar" && (
        <div className="max-w-4xl">
          <Section title="Algemeen: uit de geaccordeerde offerte">
            <p className="mb-2 text-sm text-muted">Verplicht voor elke dienst voordat een specialist start.</p>
            <div className="divide-y divide-line rounded-md border border-line bg-surface">
              {fields.filter((f) => f.scope === "startklaar").map((f) => (
                <FieldEditor key={f.definitionId} clientId={id} field={{ ...f, updatedAt: f.updatedAt?.toISOString() ?? null }} canEdit={d.canEdit} />
              ))}
            </div>
          </Section>
          {services.length === 0 && (
            <Section>
              <Empty>Voeg eerst een dienst toe op het overzicht; dan verschijnt hier de dienstbriefing.</Empty>
            </Section>
          )}
          {readinessPerService.map(({ s, r }) => {
            const own = fields.filter((f) => f.scope === "dienst" && f.serviceTypeId === s.serviceTypeId);
            return (
              <Section
                key={s.id}
                title={<span id={`dienst-${s.id}`}>{s.name}</span>}
                actions={
                  <span className={`tabular text-sm ${r.ready ? "text-success" : "text-warning"}`}>
                    {r.ready ? "Startklaar" : `${r.done}/${r.total} verplicht ingevuld`}
                  </span>
                }
              >
                {own.length ? (
                  <div className="divide-y divide-line rounded-md border border-line bg-surface">
                    {own.map((f) => (
                      <FieldEditor key={f.definitionId} clientId={id} field={{ ...f, updatedAt: f.updatedAt?.toISOString() ?? null }} canEdit={d.canEdit} />
                    ))}
                  </div>
                ) : (
                  <Empty>Voor deze dienst zijn nog geen extra velden ingesteld.</Empty>
                )}
                {r.ready && (s.status === "gepland" || s.status === "actief") && (
                  <div className="mt-2">
                    <ButtonLink href={`/vastleggen?soort=werkitem&klant=${id}&dienst=${s.id}&type=overdracht`} variant="primary">
                      Overdragen aan specialist
                    </ButtonLink>
                  </div>
                )}
              </Section>
            );
          })}
        </div>
      )}

      {tab === "werk" && (
        <>
          <Section title="Open">
            <WorkItemTable items={openItems} show={["from", "to", "turn", "status", "due"]} empty={<Empty>Geen open werk.</Empty>} />
          </Section>
          <Section title="Afgerond">
            <WorkItemTable items={(await listWorkItems(actor, { clientId: id, status: "afgerond" })).slice(0, 50)} show={["to", "status", "due"]} empty={<Empty>Nog niets afgerond.</Empty>} />
          </Section>
        </>
      )}

      {tab === "afspraken" && (
        <div className="max-w-4xl">
          <Section title="Wat hebben we beloofd">
            {d.canEdit && <AgreementForm clientId={id} services={services.map((s) => ({ id: s.id, name: s.name }))} />}
            <ul className="mt-3 divide-y divide-line rounded-md border border-line bg-surface">
              {(await listAgreements(actor, id)).map((a) => (
                <li key={a.id} className="px-3 py-2 text-sm">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="flex-1">{a.description}</span>
                    {a.inScope === "nee" && <Badge tone="warning">Meerwerk</Badge>}
                    {a.inScope === "ja" && <Badge tone="neutral">Binnen scope</Badge>}
                    {a.confirmed && <Badge tone="success">Bevestigd</Badge>}
                  </div>
                  <div className="text-xs text-muted">
                    {formatDate(a.agreedOn)} · {a.agreedBy ?? "?"}
                    {a.serviceName ? ` · ${a.serviceName}` : ""}
                    {a.sourceCommunicationId && (
                      <>
                        {" · "}
                        <Link href={`/klanten/${id}?tab=communicatie#c-${a.sourceCommunicationId}`} className="underline">bron</Link>
                      </>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </Section>
        </div>
      )}

      {tab === "communicatie" && (
        <div className="max-w-4xl">
          <Section title="Communicatie" actions={<ButtonLink href={`/vastleggen?soort=communicatie&klant=${id}`} variant="primary">Bericht vastleggen</ButtonLink>}>
            <ul className="space-y-3">
              {(await listCommunications(actor, id)).map((c) => (
                <li key={c.id} id={`c-${c.id}`} className="rounded-md border border-line bg-surface target:border-brand">
                  <div className="flex flex-wrap items-center gap-2 border-b border-line px-3 py-2 text-xs text-muted">
                    <Badge tone="neutral">{COMM_KIND_LABELS[c.kind]}</Badge>
                    <span>{c.author} · {formatDateTime(c.occurredAt)}</span>
                    <span className="ml-auto">
                      {c.followUps > 0 ? `${c.followUps} opvolging(en)` : ""}
                    </span>
                    <ProcessedToggle id={c.id} clientId={id} status={c.processingStatus as "onverwerkt" | "verwerkt" | "geen_actie"} />
                  </div>
                  <div className="px-3 py-2 text-sm">
                    {c.subject && <div className="font-medium">{c.subject}</div>}
                    <p className="whitespace-pre-wrap">{c.body}</p>
                  </div>
                </li>
              ))}
            </ul>
          </Section>
        </div>
      )}

      {tab === "werklog" && (
        <Section title="Werklogboek" actions={<ButtonLink href={`/vastleggen?soort=werklog&klant=${id}`} variant="primary">Werk vastleggen</ButtonLink>}>
          <WorkLogTable rows={await listWorkLogs(actor, { clientId: id })} />
        </Section>
      )}

      {tab === "historie" && (
        <div className="max-w-4xl">
          <Section title="Wijzigingen in klantgegevens">
            <ul className="divide-y divide-line rounded-md border border-line bg-surface">
              {(await getFieldHistory(actor, id, 200)).map((h) => (
                <li key={h.id} className="px-3 py-2 text-sm">
                  <div>
                    <strong>{h.fieldLabel}</strong>{" "}
                    <span className="text-muted">door {h.changedBy ?? "?"} · {formatDateTime(h.changedAt)}</span>
                  </div>
                  <div className="grid gap-1 text-xs sm:grid-cols-2">
                    <span className="text-muted line-through">{h.oldValue ?? "(leeg)"}</span>
                    <span>{h.newValue ?? "(leeg)"}</span>
                  </div>
                </li>
              ))}
            </ul>
          </Section>
        </div>
      )}
    </div>
  );
}

function groupBy<T>(list: T[], key: (t: T) => string): [string, T[]][] {
  const m = new Map<string, T[]>();
  for (const x of list) m.set(key(x), [...(m.get(key(x)) ?? []), x]);
  return [...m.entries()];
}
