"use client";

import Link from "next/link";
import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, Pencil, Plus, X } from "lucide-react";
import { Avatar, Badge, Button, ErrorText, inputCls, Label, textareaCls } from "@/components/ui";
import { formatDate, formatDateTime, todayIso } from "@/lib/format";
import {
  addAgreementAction,
  addContactAction,
  addServiceAction,
  removeContactAction,
  removeTeamMemberAction,
  setClientFieldAction,
  setCommunicationProcessedAction,
  setTeamMemberAction,
  updateClientBasicsAction,
  updateServiceStatusAction,
} from "../../actions";

function useAction() {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string>();
  const run = (fn: () => Promise<{ ok: boolean; error?: string } | void>, onOk?: () => void) =>
    start(async () => {
      setError(undefined);
      const res = await fn();
      if (res && !res.ok) return setError(res.error);
      onOk?.();
      router.refresh();
    });
  return { pending, error, run, setError };
}

/* ───────────── Veld met autosave, historie en bevestiging ───────────── */

export function FieldEditor({
  clientId,
  canEdit,
  field,
}: {
  clientId: string;
  canEdit: boolean;
  field: {
    definitionId: string;
    label: string;
    help: string | null;
    type: string;
    options: string[] | null;
    required: boolean;
    value: string | null;
    confirmed: boolean;
    version: number | null;
    updatedAt: string | null;
    updatedByName: string | null;
  };
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(field.value ?? "");
  const { pending, error, run } = useAction();
  // Voorkomt dubbel opslaan (blur + klik op Opslaan) met dezelfde versie.
  const inFlight = useRef<string | null>(null);
  const save = (value: string | null, confirmed?: boolean) => {
    const sig = `${value ?? ""}|${confirmed ?? ""}`;
    if (inFlight.current === sig) return;
    inFlight.current = sig;
    run(
      async () => {
        try {
          return await setClientFieldAction({ clientId, definitionId: field.definitionId, value, confirmed, expectedVersion: field.version });
        } finally {
          inFlight.current = null;
        }
      },
      () => setEditing(false),
    );
  };
  const id = `f-${field.definitionId}`;
  const empty = !field.value;

  if (field.type === "check")
    return (
      <div className="flex items-center gap-3 px-3 py-2">
        <input
          id={id}
          type="checkbox"
          className="h-4 w-4 accent-[var(--brand)]"
          checked={field.value === "true"}
          disabled={!canEdit || pending}
          onChange={(e) => save(e.target.checked ? "true" : null)}
        />
        <label htmlFor={id} className="flex-1 text-sm">
          {field.label}
          {field.required && <span className="ml-1 text-xs text-muted">verplicht</span>}
          {field.help && <span className="block text-xs text-muted">{field.help}</span>}
        </label>
        {field.updatedAt && <span className="text-xs text-muted">{field.updatedByName?.split(" ")[0]} · {formatDateTime(field.updatedAt)}</span>}
        <ErrorText>{error}</ErrorText>
      </div>
    );

  return (
    <div className="grid gap-1 px-3 py-2 sm:grid-cols-[220px_1fr]">
      <div className="text-sm text-muted">
        <label htmlFor={id}>{field.label}</label>
        {field.required && <span className={`ml-1 text-xs ${empty ? "text-warning" : ""}`}>verplicht</span>}
      </div>
      <div className="min-w-0">
        {editing ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              save(draft);
            }}
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                setDraft(field.value ?? "");
                setEditing(false);
              }
            }}
            className="space-y-2"
          >
            {field.type === "textarea" ? (
              <textarea id={id} autoFocus rows={4} className={textareaCls} value={draft} onChange={(e) => setDraft(e.target.value)} onBlur={() => draft !== (field.value ?? "") && save(draft)} />
            ) : field.type === "select" && field.options ? (
              <select id={id} autoFocus className={inputCls} value={draft} onChange={(e) => { setDraft(e.target.value); save(e.target.value); }}>
                <option value="">Kies</option>
                {field.options.map((o) => <option key={o}>{o}</option>)}
              </select>
            ) : (
              <input id={id} autoFocus type={field.type === "url" ? "url" : "text"} className={inputCls} value={draft} onChange={(e) => setDraft(e.target.value)} onBlur={() => draft !== (field.value ?? "") && save(draft)} />
            )}
            {field.help && <p className="text-xs text-muted">{field.help}</p>}
            <div className="flex gap-2">
              <Button type="submit" size="sm" variant="primary" disabled={pending}>Opslaan</Button>
              <Button type="button" size="sm" variant="ghost" onClick={() => { setDraft(field.value ?? ""); setEditing(false); }}>Annuleren</Button>
            </div>
            <ErrorText>{error}</ErrorText>
          </form>
        ) : (
          <div className="group flex items-start gap-2">
            <button
              type="button"
              id={id}
              disabled={!canEdit}
              onClick={() => canEdit && setEditing(true)}
              className={`min-w-0 flex-1 rounded-sm text-left text-sm whitespace-pre-wrap ${canEdit ? "hover:bg-surface-muted" : ""} ${empty ? "text-muted italic" : ""}`}
            >
              {field.value ?? (canEdit ? "Nog niet ingevuld, klik om aan te vullen" : "Nog niet ingevuld")}
            </button>
            {!empty && (
              <button
                type="button"
                disabled={!canEdit || pending}
                onClick={() => save(field.value, !field.confirmed)}
                title={field.confirmed ? "Bevestigd door klant. Klik om bevestiging in te trekken." : "Markeer als bevestigd door klant"}
                className="shrink-0"
              >
                {field.confirmed ? <Badge tone="success">Bevestigd</Badge> : <Badge tone="neutral">Concept</Badge>}
              </button>
            )}
            {canEdit && <Pencil size={14} className="mt-0.5 shrink-0 text-muted opacity-0 group-hover:opacity-100" aria-hidden />}
          </div>
        )}
        {!editing && field.updatedAt && (
          <div className="mt-0.5 text-xs text-muted">
            {field.updatedByName} · {formatDateTime(field.updatedAt)}
          </div>
        )}
        {!editing && <ErrorText>{error}</ErrorText>}
      </div>
    </div>
  );
}

/* ───────────── Basisgegevens ───────────── */

export function BasicsEditor({
  clientId,
  version,
  canEdit,
  rows,
  statusOptions,
}: {
  clientId: string;
  version: number;
  canEdit: boolean;
  rows: { key: string; label: string; value: string | null; type: string }[];
  statusOptions: { value: string; label: string }[];
}) {
  const [editing, setEditing] = useState<string | null>(null);
  const { pending, error, run } = useAction();
  return (
    <div className="divide-y divide-line rounded-md border border-line bg-surface">
      {rows.map((r) => (
        <div key={r.key} className="grid gap-1 px-3 py-2 sm:grid-cols-[220px_1fr]">
          <label htmlFor={`b-${r.key}`} className="text-sm text-muted">{r.label}</label>
          {editing === r.key ? (
            <form
              className="flex flex-wrap gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                const v = String(new FormData(e.currentTarget).get("v") ?? "");
                run(() => updateClientBasicsAction({ clientId, expectedVersion: version, patch: { [r.key]: v } }), () => setEditing(null));
              }}
            >
              {r.type === "status" ? (
                <select id={`b-${r.key}`} name="v" defaultValue={r.value ?? ""} className={`${inputCls} max-w-56`} autoFocus>
                  {statusOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
              ) : r.type === "textarea" ? (
                <textarea id={`b-${r.key}`} name="v" defaultValue={r.value ?? ""} rows={3} className={textareaCls} autoFocus />
              ) : (
                <input id={`b-${r.key}`} name="v" type={r.type === "date" ? "date" : r.type === "url" ? "url" : "text"} defaultValue={r.value ?? ""} className={`${inputCls} max-w-md`} autoFocus />
              )}
              <Button type="submit" size="sm" variant="primary" disabled={pending}>Opslaan</Button>
              <Button type="button" size="sm" variant="ghost" onClick={() => setEditing(null)}>Annuleren</Button>
              <ErrorText>{error}</ErrorText>
            </form>
          ) : (
            <button
              type="button"
              id={`b-${r.key}`}
              disabled={!canEdit}
              onClick={() => setEditing(r.key)}
              className={`rounded-sm text-left text-sm whitespace-pre-wrap ${canEdit ? "hover:bg-surface-muted" : ""} ${r.value ? "" : "text-muted italic"}`}
            >
              {r.value
                ? r.type === "status"
                  ? statusOptions.find((o) => o.value === r.value)?.label
                  : r.type === "date"
                    ? formatDate(r.value)
                    : r.value
                : "Leeg"}
            </button>
          )}
        </div>
      ))}
    </div>
  );
}

/* ───────────── Klantteam ───────────── */

export function TeamPanel({
  clientId,
  canEdit,
  canChangePm,
  members,
  employees,
  services,
}: {
  clientId: string;
  canEdit: boolean;
  canChangePm: boolean;
  members: { id: string; name: string; initials: string; role: string; roleLabel: string; service: string | null }[];
  employees: { id: string; name: string }[];
  services: { id: string; name: string }[];
}) {
  const [adding, setAdding] = useState(false);
  const { pending, error, run } = useAction();
  return (
    <div className="space-y-2">
      <ul className="space-y-1.5">
        {members.map((m) => (
          <li key={m.id} className="flex items-center gap-2 text-sm">
            <Avatar initials={m.initials} title={m.name} />
            <span className="flex-1">
              {m.name}
              <span className="block text-xs text-muted">
                {m.roleLabel}
                {m.service ? ` · ${m.service}` : ""}
              </span>
            </span>
            {canEdit && m.role !== "projectmanager" && (
              <button className="rounded-sm p-1 text-muted hover:bg-surface-muted hover:text-danger" aria-label={`${m.name} verwijderen uit klantteam`} onClick={() => run(() => removeTeamMemberAction({ clientId, memberId: m.id }))}>
                <X size={14} />
              </button>
            )}
          </li>
        ))}
      </ul>
      {canEdit &&
        (adding ? (
          <form
            className="space-y-2 rounded-md bg-surface-muted p-2"
            onSubmit={(e) => {
              e.preventDefault();
              const fd = new FormData(e.currentTarget);
              run(
                () =>
                  setTeamMemberAction({
                    clientId,
                    employeeId: String(fd.get("employeeId")),
                    role: String(fd.get("role")) as "specialist",
                    clientServiceId: String(fd.get("service") || "") || null,
                  }),
                () => setAdding(false),
              );
            }}
          >
            <select name="employeeId" required className={inputCls} aria-label="Medewerker">
              {employees.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
            </select>
            <select name="role" className={inputCls} aria-label="Rol" defaultValue="specialist">
              <option value="specialist">Specialist</option>
              <option value="accountmanager">Accountmanager</option>
              <option value="vervanger">Vervanger</option>
              {canChangePm && <option value="projectmanager">Projectmanager (vervangt huidige)</option>}
            </select>
            <select name="service" className={inputCls} aria-label="Dienst" defaultValue="">
              <option value="">Geen specifieke dienst</option>
              {services.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
            <div className="flex gap-2">
              <Button size="sm" variant="primary" disabled={pending}>Toevoegen</Button>
              <Button size="sm" type="button" variant="ghost" onClick={() => setAdding(false)}>Annuleren</Button>
            </div>
          </form>
        ) : (
          <Button size="sm" variant="ghost" onClick={() => setAdding(true)}><Plus size={14} /> Teamlid</Button>
        ))}
      <ErrorText>{error}</ErrorText>
    </div>
  );
}

/* ───────────── Contactpersonen ───────────── */

export function ContactsPanel({
  clientId,
  canEdit,
  contacts,
}: {
  clientId: string;
  canEdit: boolean;
  contacts: { id: string; name: string; role: string | null; email: string | null; phone: string | null; preferredChannel: string | null; isPrimary: boolean }[];
}) {
  const [adding, setAdding] = useState(false);
  const { pending, error, run } = useAction();
  return (
    <div className="space-y-2">
      {contacts.length === 0 && <p className="text-sm text-muted">Nog geen contactpersonen.</p>}
      <ul className="space-y-2">
        {contacts.map((c) => (
          <li key={c.id} className="group text-sm">
            <div className="flex items-center gap-2">
              <span className="flex-1 font-medium">{c.name}</span>
              {c.isPrimary && <Badge tone="brand">Primair</Badge>}
              {canEdit && (
                <button className="rounded-sm p-1 text-muted opacity-0 group-hover:opacity-100 hover:text-danger focus:opacity-100" aria-label={`${c.name} verwijderen`} onClick={() => run(() => removeContactAction({ clientId, contactId: c.id }))}>
                  <X size={14} />
                </button>
              )}
            </div>
            <div className="text-xs text-muted">
              {[c.role, c.preferredChannel && `voorkeur: ${c.preferredChannel}`].filter(Boolean).join(" · ")}
            </div>
            <div className="text-xs">
              {c.email && <a href={`mailto:${c.email}`} className="mr-2 underline">{c.email}</a>}
              {c.phone && <a href={`tel:${c.phone}`} className="underline">{c.phone}</a>}
            </div>
          </li>
        ))}
      </ul>
      {canEdit &&
        (adding ? (
          <form
            className="space-y-2 rounded-md bg-surface-muted p-2"
            onSubmit={(e) => {
              e.preventDefault();
              const fd = new FormData(e.currentTarget);
              const g = (k: string) => String(fd.get(k) ?? "");
              run(
                () => addContactAction({ clientId, name: g("name"), role: g("role"), email: g("email"), phone: g("phone"), preferredChannel: g("channel"), isPrimary: fd.get("primary") === "on" }),
                () => setAdding(false),
              );
            }}
          >
            <input name="name" required placeholder="Naam" aria-label="Naam" className={inputCls} />
            <input name="role" placeholder="Functie" aria-label="Functie" className={inputCls} />
            <input name="email" type="email" placeholder="E-mail" aria-label="E-mail" className={inputCls} />
            <input name="phone" placeholder="Telefoon" aria-label="Telefoon" className={inputCls} />
            <select name="channel" aria-label="Voorkeurskanaal" className={inputCls} defaultValue="">
              <option value="">Voorkeurskanaal</option>
              <option>Mail</option>
              <option>Telefoon</option>
              <option>WhatsApp</option>
            </select>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="primary" /> Primair contact</label>
            <div className="flex gap-2">
              <Button size="sm" variant="primary" disabled={pending}>Toevoegen</Button>
              <Button size="sm" type="button" variant="ghost" onClick={() => setAdding(false)}>Annuleren</Button>
            </div>
          </form>
        ) : (
          <Button size="sm" variant="ghost" onClick={() => setAdding(true)}><Plus size={14} /> Contactpersoon</Button>
        ))}
      <ErrorText>{error}</ErrorText>
    </div>
  );
}

/* ───────────── Diensten ───────────── */

export function ServicesPanel({
  clientId,
  canEdit,
  services,
  serviceTypes,
  employees,
}: {
  clientId: string;
  canEdit: boolean;
  services: { id: string; name: string; status: string; statusLabel: string; startsOn: string | null; ready: boolean; done: number; total: number; specialists: string[] }[];
  serviceTypes: { id: string; name: string }[];
  employees: { id: string; name: string }[];
}) {
  const [adding, setAdding] = useState(false);
  const { pending, error, run } = useAction();
  return (
    <div className="space-y-2">
      {services.length ? (
        <div className="overflow-x-auto rounded-md border border-line bg-surface">
          <table className="w-full text-sm">
            <thead className="bg-surface-muted text-left text-xs text-muted">
              <tr>
                <th className="px-3 py-2 font-medium">Dienst</th>
                <th className="px-3 py-2 font-medium">Status</th>
                <th className="px-3 py-2 font-medium">Specialist</th>
                <th className="px-3 py-2 font-medium">Startklaar</th>
              </tr>
            </thead>
            <tbody>
              {services.map((s) => (
                <tr key={s.id} className="border-t border-line">
                  <td className="px-3 py-2 font-medium">{s.name}</td>
                  <td className="px-3 py-2">
                    {canEdit ? (
                      <select
                        aria-label={`Status ${s.name}`}
                        defaultValue={s.status}
                        className="h-7 rounded-sm border border-line bg-surface px-1 text-sm"
                        onChange={(e) => run(() => updateServiceStatusAction({ clientId, serviceId: s.id, status: e.target.value as "actief" }))}
                      >
                        <option value="gepland">Gepland</option>
                        <option value="actief">Actief</option>
                        <option value="gepauzeerd">Gepauzeerd</option>
                        <option value="opgeleverd">Opgeleverd</option>
                        <option value="beeindigd">Beëindigd</option>
                      </select>
                    ) : (
                      s.statusLabel
                    )}
                  </td>
                  <td className="px-3 py-2">{s.specialists.join(", ") || <span className="text-muted">-</span>}</td>
                  <td className="px-3 py-2">
                    <Link href={`/klanten/${clientId}?tab=startklaar#dienst-${s.id}`} className="inline-flex items-center gap-1 hover:underline">
                      {s.ready ? (
                        <span className="text-success inline-flex items-center gap-1"><Check size={14} /> Ja</span>
                      ) : (
                        <span className="tabular text-warning">{s.done}/{s.total}</span>
                      )}
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="text-sm text-muted">Nog geen diensten.</p>
      )}
      {canEdit &&
        (adding ? (
          <form
            className="grid max-w-xl gap-2 rounded-md bg-surface-muted p-3 sm:grid-cols-2"
            onSubmit={(e) => {
              e.preventDefault();
              const fd = new FormData(e.currentTarget);
              run(
                () =>
                  addServiceAction({
                    clientId,
                    serviceTypeId: String(fd.get("type")),
                    status: String(fd.get("status")) as "gepland",
                    startsOn: String(fd.get("startsOn") || "") || null,
                    specialistId: String(fd.get("specialist") || "") || null,
                    scopeSummary: String(fd.get("scope") || "") || null,
                  }),
                () => setAdding(false),
              );
            }}
          >
            <div>
              <Label htmlFor="svc-type">Dienst</Label>
              <select id="svc-type" name="type" required className={inputCls}>
                {serviceTypes.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
              </select>
            </div>
            <div>
              <Label htmlFor="svc-status">Status</Label>
              <select id="svc-status" name="status" className={inputCls} defaultValue="gepland">
                <option value="gepland">Gepland</option>
                <option value="actief">Actief</option>
              </select>
            </div>
            <div>
              <Label htmlFor="svc-spec" hint="optioneel">Specialist</Label>
              <select id="svc-spec" name="specialist" className={inputCls} defaultValue="">
                <option value="">Nog niet bekend</option>
                {employees.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
              </select>
            </div>
            <div>
              <Label htmlFor="svc-start" hint="optioneel">Startdatum</Label>
              <input id="svc-start" name="startsOn" type="date" className={inputCls} />
            </div>
            <div className="sm:col-span-2">
              <Label htmlFor="svc-scope" hint="optioneel">Wat is inbegrepen (kort)</Label>
              <input id="svc-scope" name="scope" className={inputCls} />
            </div>
            <div className="flex gap-2 sm:col-span-2">
              <Button size="sm" variant="primary" disabled={pending}>Dienst toevoegen</Button>
              <Button size="sm" type="button" variant="ghost" onClick={() => setAdding(false)}>Annuleren</Button>
            </div>
          </form>
        ) : (
          <Button size="sm" variant="ghost" onClick={() => setAdding(true)}><Plus size={14} /> Dienst</Button>
        ))}
      <ErrorText>{error}</ErrorText>
    </div>
  );
}

/* ───────────── Afspraken ───────────── */

export function AgreementForm({ clientId, services }: { clientId: string; services: { id: string; name: string }[] }) {
  const { pending, error, run } = useAction();
  const [key, setKey] = useState(0);
  return (
    <form
      key={key}
      className="grid gap-2 rounded-md border border-line bg-surface p-3 sm:grid-cols-[1fr_150px_160px]"
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        run(
          () =>
            addAgreementAction({
              clientId,
              description: String(fd.get("description")),
              agreedOn: String(fd.get("agreedOn")),
              inScope: String(fd.get("inScope")) as "ja",
              clientServiceId: String(fd.get("service") || "") || null,
              confirmed: fd.get("confirmed") === "on",
            }),
          () => setKey((k) => k + 1),
        );
      }}
    >
      <div className="sm:col-span-3">
        <Label htmlFor="ag-desc">Nieuwe afspraak met de klant</Label>
        <textarea id="ag-desc" name="description" required rows={2} className={textareaCls} placeholder="Bijvoorbeeld: maandelijkse rapportage op de eerste maandag van de maand" />
      </div>
      <div>
        <Label htmlFor="ag-service">Dienst</Label>
        <select id="ag-service" name="service" className={inputCls} defaultValue="">
          <option value="">Algemeen</option>
          {services.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
      </div>
      <div>
        <Label htmlFor="ag-date">Datum</Label>
        <input id="ag-date" name="agreedOn" type="date" defaultValue={todayIso()} required className={inputCls} />
      </div>
      <div>
        <Label htmlFor="ag-scope">Binnen offerte?</Label>
        <select id="ag-scope" name="inScope" className={inputCls} defaultValue="onbekend">
          <option value="onbekend">Nog niet bekend</option>
          <option value="ja">Ja, inbegrepen</option>
          <option value="nee">Nee, meerwerk</option>
        </select>
      </div>
      <label className="flex items-center gap-2 text-sm sm:col-span-2"><input type="checkbox" name="confirmed" /> Klant heeft dit bevestigd</label>
      <div className="sm:text-right"><Button variant="primary" disabled={pending}>Afspraak vastleggen</Button></div>
      <div className="sm:col-span-3"><ErrorText>{error}</ErrorText></div>
    </form>
  );
}

/* ───────────── Communicatie: verwerkingsstatus ───────────── */

export function ProcessedToggle({ id, clientId, status }: { id: string; clientId: string; status: "onverwerkt" | "verwerkt" | "geen_actie" }) {
  const { pending, run } = useAction();
  return (
    <select
      aria-label="Verwerkingsstatus"
      value={status}
      disabled={pending}
      onChange={(e) => run(() => setCommunicationProcessedAction({ id, clientId, status: e.target.value as "verwerkt" }))}
      className={`h-6 rounded-sm border px-1 text-xs ${status === "onverwerkt" ? "border-warning text-warning" : "border-line text-muted"}`}
    >
      <option value="onverwerkt">Onverwerkt</option>
      <option value="verwerkt">Verwerkt</option>
      <option value="geen_actie">Geen actie nodig</option>
    </select>
  );
}
