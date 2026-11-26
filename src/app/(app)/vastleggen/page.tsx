import type { Metadata } from "next";
import { requireActor } from "@/server/context";
import { getClient, listClients, listEmployees } from "@/server/services/clients";
import { PageHeader, Tabs } from "@/components/ui";
import { CaptureForms } from "./capture-forms";

export const metadata: Metadata = { title: "Vastleggen" };

export default async function CapturePage({
  searchParams,
}: {
  searchParams: Promise<{ soort?: string; klant?: string; dienst?: string; type?: string }>;
}) {
  const actor = await requireActor();
  const sp = await searchParams;
  const soort = (["werkitem", "werklog", "communicatie"] as const).find((s) => s === sp.soort) ?? "werkitem";
  const [clients, emps] = await Promise.all([listClients(actor), listEmployees()]);
  const preset = sp.klant ? await getClient(actor, sp.klant) : null;
  const qs = (s: string) => `/vastleggen?soort=${s}${sp.klant ? `&klant=${sp.klant}` : ""}`;

  return (
    <div>
      <PageHeader title="Vastleggen">
        <Tabs
          active={soort}
          items={[
            { key: "werkitem", label: "Taak, verzoek of overdracht", href: qs("werkitem") },
            { key: "werklog", label: "Uitgevoerd werk", href: qs("werklog") },
            { key: "communicatie", label: "Klantcontact of bericht", href: qs("communicatie") },
          ]}
        />
      </PageHeader>
      <div className="max-w-3xl px-4 py-4 md:px-6">
        <CaptureForms
          soort={soort}
          me={actor.employeeId}
          clients={clients.map((c) => ({ id: c.id, name: c.name, shortCode: c.shortCode, pmId: c.pmId }))}
          employees={emps.map((e) => ({ id: e.id, name: e.name, jobTitle: e.jobTitle }))}
          preset={{
            clientId: preset?.client.id ?? null,
            serviceId: sp.dienst ?? null,
            kind: sp.type === "overdracht" ? "overdracht" : null,
            services: preset?.services.map((s) => ({ id: s.id, name: s.name })) ?? [],
            specialistByService: Object.fromEntries((preset?.team ?? []).filter((t) => t.serviceId).map((t) => [t.serviceId!, t.employeeId])),
          }}
        />
      </div>
    </div>
  );
}
