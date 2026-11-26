import type { Metadata } from "next";
import { requireActor } from "@/server/context";
import { listEmployees } from "@/server/services/clients";
import { PageHeader } from "@/components/ui";
import { NewClientForm } from "./new-client-form";

export const metadata: Metadata = { title: "Nieuwe klant" };

export default async function NewClientPage() {
  const actor = await requireActor();
  const emps = await listEmployees();
  return (
    <div>
      <PageHeader title="Nieuwe klant" />
      <div className="max-w-lg px-4 py-4 md:px-6">
        <NewClientForm employees={emps.map((e) => ({ id: e.id, name: e.name }))} me={actor.employeeId} />
      </div>
    </div>
  );
}
