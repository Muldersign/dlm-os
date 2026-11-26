"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2 } from "lucide-react";
import { Button, ErrorText, inputCls, Label, textareaCls } from "@/components/ui";
import { addDaysIso, todayIso } from "@/lib/format";
import { createCommunicationAction, createWorkItemAction, createWorkLogAction } from "../actions";

type Client = { id: string; name: string; shortCode: string; pmId: string | null };
type Emp = { id: string; name: string; jobTitle: string | null };
type Preset = {
  clientId: string | null;
  serviceId: string | null;
  kind: "overdracht" | null;
  services: { id: string; name: string }[];
  specialistByService: Record<string, string>;
};

function nextWorkday(days: number) {
  let d = todayIso();
  let left = days;
  while (left > 0) {
    d = addDaysIso(d, 1);
    const wd = new Date(d + "T12:00:00Z").getUTCDay();
    if (wd !== 0 && wd !== 6) left--;
  }
  return d;
}

function ClientSelect({ clients, value, onChange, required, id = "client" }: { clients: Client[]; value: string; onChange: (v: string) => void; required?: boolean; id?: string }) {
  return (
    <select id={id} name="clientId" value={value} onChange={(e) => onChange(e.target.value)} required={required} className={inputCls}>
      <option value="">{required ? "Kies een klant" : "Intern (geen klant)"}</option>
      {clients.map((c) => (
        <option key={c.id} value={c.id}>
          {c.name} ({c.shortCode})
        </option>
      ))}
    </select>
  );
}

export function CaptureForms(props: { soort: "werkitem" | "werklog" | "communicatie"; me: string; clients: Client[]; employees: Emp[]; preset: Preset }) {
  if (props.soort === "werklog") return <WorkLogForm {...props} />;
  if (props.soort === "communicatie") return <CommunicationForm {...props} />;
  return <WorkItemForm {...props} />;
}

/* ───────────── Werkitem ───────────── */

function WorkItemForm({ me, clients, employees, preset }: { me: string; clients: Client[]; employees: Emp[]; preset: Preset }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string>();
  const [kind, setKind] = useState<string>(preset.kind ?? "verzoek");
  const [clientId, setClientId] = useState(preset.clientId ?? "");
  const [assignee, setAssignee] = useState<string>((preset.serviceId && preset.specialistByService[preset.serviceId]) || "");
  const [notReady, setNotReady] = useState(false);

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        const g = (k: string) => String(fd.get(k) ?? "");
        start(async () => {
          setError(undefined);
          const res = await createWorkItemAction({
            kind: kind as "verzoek",
            title: g("title"),
            assigneeId: g("assigneeId"),
            dueDate: g("dueDate"),
            clientId: clientId || null,
            clientServiceId: g("clientServiceId") || null,
            expectedResult: g("expectedResult"),
            description: g("description"),
            priority: g("priority") as "normaal",
            responseDue: g("responseDue") || null,
            allowIncomplete: fd.get("allowIncomplete") === "on",
          });
          if (!res.ok) {
            setError(res.error);
            if (res.error.startsWith("Nog niet startklaar")) setNotReady(true);
            return;
          }
          router.push(`/werk/${res.data!.number}`);
        });
      }}
    >
      <fieldset>
        <legend className="mb-1 text-xs font-medium text-muted">Soort</legend>
        <div className="flex flex-wrap gap-1">
          {[
            ["verzoek", "Verzoek aan collega"],
            ["overdracht", "Overdracht"],
            ["taak", "Taak"],
            ["toezegging", "Toezegging aan klant"],
          ].map(([k, l]) => (
            <label key={k} className={`cursor-pointer rounded-md border px-3 py-1.5 text-sm ${kind === k ? "border-brand bg-brand-soft text-brand" : "border-line-strong"}`}>
              <input type="radio" name="kind" value={k} checked={kind === k} onChange={() => setKind(k)} className="sr-only" />
              {l}
            </label>
          ))}
        </div>
        <p className="mt-1 text-xs text-muted">
          {kind === "verzoek" && "De ontvanger accepteert, vraagt info of stelt een andere deadline voor. Jij ziet het onder Ik wacht op."}
          {kind === "overdracht" && "Een complete dienst gaat naar een specialist. Kan pas als de dienst startklaar is."}
          {kind === "taak" && "Iets wat jij of een collega moet doen, zonder reactieronde."}
          {kind === "toezegging" && "Iets wat we de klant hebben beloofd, met datum."}
        </p>
      </fieldset>

      <div>
        <Label htmlFor="title">Wat moet er gebeuren?</Label>
        <input id="title" name="title" required autoFocus maxLength={200} className={inputCls} />
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <Label htmlFor="client">Klant</Label>
          <ClientSelect clients={clients} value={clientId} onChange={setClientId} required={kind === "overdracht"} />
        </div>
        {preset.clientId === clientId && preset.services.length > 0 && (
          <div>
            <Label htmlFor="clientServiceId" hint={kind === "overdracht" ? "bepaalt de startklaar-check" : "optioneel"}>Dienst</Label>
            <select
              id="clientServiceId"
              name="clientServiceId"
              defaultValue={preset.serviceId ?? ""}
              className={inputCls}
              onChange={(e) => {
                const sp = preset.specialistByService[e.target.value];
                if (sp && !assignee) setAssignee(sp);
              }}
            >
              <option value="">Geen specifieke dienst</option>
              {preset.services.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>
        )}
        <div>
          <Label htmlFor="assigneeId">Wie is verantwoordelijk?</Label>
          <select id="assigneeId" name="assigneeId" required value={assignee} onChange={(e) => setAssignee(e.target.value)} className={inputCls}>
            <option value="" disabled>Kies een persoon</option>
            {employees.map((e) => (
              <option key={e.id} value={e.id}>
                {e.id === me ? `${e.name} (ik)` : e.name}
                {e.jobTitle ? ` · ${e.jobTitle}` : ""}
              </option>
            ))}
          </select>
        </div>
        <div>
          <Label htmlFor="dueDate">Deadline</Label>
          <input id="dueDate" name="dueDate" type="date" required defaultValue={nextWorkday(2)} className={inputCls} />
        </div>
      </div>

      <div>
        <Label htmlFor="expectedResult" hint={kind === "verzoek" || kind === "overdracht" ? "aanbevolen" : "optioneel"}>Gewenst resultaat: wanneer is het klaar?</Label>
        <textarea id="expectedResult" name="expectedResult" rows={2} className={textareaCls} />
      </div>
      <details className="rounded-md border border-line bg-surface px-3 py-2">
        <summary className="cursor-pointer text-sm text-muted">Meer opties</summary>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Label htmlFor="description">Toelichting</Label>
            <textarea id="description" name="description" rows={3} className={textareaCls} />
          </div>
          <div>
            <Label htmlFor="priority">Prioriteit</Label>
            <select id="priority" name="priority" defaultValue="normaal" className={inputCls}>
              <option value="laag">Laag</option>
              <option value="normaal">Normaal</option>
              <option value="hoog">Hoog</option>
              <option value="blokkerend">Blokkeert ander werk</option>
            </select>
          </div>
          {(kind === "verzoek" || kind === "overdracht") && (
            <div>
              <Label htmlFor="responseDue">Reactie gewenst voor</Label>
              <input id="responseDue" name="responseDue" type="date" defaultValue={nextWorkday(1)} className={inputCls} />
            </div>
          )}
        </div>
      </details>

      {notReady && kind === "overdracht" && (
        <label className="flex items-start gap-2 rounded-md bg-warning-soft px-3 py-2 text-sm text-warning">
          <input type="checkbox" name="allowIncomplete" className="mt-0.5" />
          Toch overdragen. De ontbrekende punten worden bij de overdracht vermeld en blijven jouw verantwoordelijkheid.
        </label>
      )}
      <ErrorText>{error}</ErrorText>
      <Button type="submit" variant="primary" disabled={pending}>
        {kind === "overdracht" ? "Overdragen" : kind === "verzoek" ? "Verzoek versturen" : "Opslaan"}
      </Button>
    </form>
  );
}

/* ───────────── Werklog ───────────── */

function WorkLogForm({ clients, preset }: { clients: Client[]; preset: Preset }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string>();
  const [saved, setSaved] = useState<string>();
  const [clientId, setClientId] = useState(preset.clientId ?? "");
  const [key, setKey] = useState(0);

  return (
    <form
      key={key}
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        const minutes = Number(fd.get("minutes") || 0);
        const text = String(fd.get("quick") ?? "");
        start(async () => {
          setError(undefined);
          const res = await createWorkLogAction({
            clientId: clientId || null,
            quick: text,
            minutes: minutes > 0 ? minutes : null,
            performedOn: String(fd.get("performedOn") || "") || null,
            link: String(fd.get("link") || "") || null,
            isExtraWork: fd.get("extra") === "on",
          });
          if (!res.ok) return setError(res.error);
          setSaved(text);
          setKey((k) => k + 1);
          router.refresh();
        });
      }}
    >
      <div>
        <Label htmlFor="quick">Wat heb je gedaan?</Label>
        <input
          id="quick"
          name="quick"
          required
          autoFocus
          className={inputCls}
          placeholder={clientId ? "metadata dienstenpagina's aangepast · 25m" : "JAV · metadata dienstenpagina's aangepast · 25m"}
        />
        <p className="mt-1 text-xs text-muted">Snelinvoer: begin met de afkorting van de klant en eindig met de tijd (25m, 1u, 1,5u). Enter slaat op.</p>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="sm:col-span-2">
          <Label htmlFor="client" hint="of afkorting in de tekst">Klant</Label>
          <ClientSelect clients={clients} value={clientId} onChange={setClientId} />
        </div>
        <div>
          <Label htmlFor="performedOn">Uitgevoerd op</Label>
          <input id="performedOn" name="performedOn" type="date" defaultValue={todayIso()} max={todayIso()} className={inputCls} />
        </div>
        <div>
          <Label htmlFor="minutes" hint="of in de tekst">Minuten</Label>
          <input id="minutes" name="minutes" type="number" min={1} max={1440} step={1} className={inputCls} />
        </div>
        <div className="sm:col-span-2">
          <Label htmlFor="link" hint="optioneel">Link of resultaat</Label>
          <input id="link" name="link" type="url" className={inputCls} />
        </div>
      </div>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="extra" /> Valt buiten de afgesproken scope (meerwerk)</label>
      <ErrorText>{error}</ErrorText>
      {saved && !error && <p className="rounded-sm bg-success-soft px-2 py-1.5 text-sm text-success" role="status">Vastgelegd: {saved}</p>}
      <Button type="submit" variant="primary" disabled={pending}>Vastleggen</Button>
    </form>
  );
}

/* ───────────── Communicatie met opvolgingen ───────────── */

type Row = { type: "werkitem" | "afspraak"; kind: "taak" | "verzoek" | "toezegging" | "klantverzoek"; title: string; assigneeId: string; dueDate: string; inScope: "ja" | "nee" | "onbekend" };

function CommunicationForm({ me, clients, employees, preset }: { me: string; clients: Client[]; employees: Emp[]; preset: Preset }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string>();
  const [clientId, setClientId] = useState(preset.clientId ?? "");
  const [rows, setRows] = useState<Row[]>([]);
  const [body, setBody] = useState("");

  const addRow = (title = "") => setRows((r) => [...r, { type: "werkitem", kind: "verzoek", title, assigneeId: "", dueDate: nextWorkday(2), inScope: "onbekend" }]);
  const update = (i: number, patch: Partial<Row>) => setRows((r) => r.map((x, j) => (j === i ? { ...x, ...patch } : x)));

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        start(async () => {
          setError(undefined);
          const res = await createCommunicationAction({
            clientId,
            kind: String(fd.get("kind")) as "email",
            subject: String(fd.get("subject") || "") || null,
            body,
            occurredAt: String(fd.get("occurredAt") || "") || null,
            noActionNeeded: fd.get("noAction") === "on",
            followUps: rows.map((r) =>
              r.type === "afspraak"
                ? { type: "afspraak" as const, description: r.title, inScope: r.inScope }
                : { type: "werkitem" as const, kind: r.kind, title: r.title, assigneeId: r.assigneeId, dueDate: r.dueDate },
            ),
          });
          if (!res.ok) return setError(res.error);
          router.push(`/klanten/${clientId}?tab=communicatie#c-${res.data!.id}`);
        });
      }}
    >
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="sm:col-span-2">
          <Label htmlFor="client">Klant</Label>
          <ClientSelect clients={clients} value={clientId} onChange={setClientId} required />
        </div>
        <div>
          <Label htmlFor="kind">Soort</Label>
          <select id="kind" name="kind" defaultValue="whatsapp" className={inputCls}>
            <option value="whatsapp">WhatsApp</option>
            <option value="email">E-mail</option>
            <option value="telefoon">Telefoongesprek</option>
            <option value="meeting">Meeting</option>
            <option value="feedback">Klantfeedback</option>
            <option value="wijzigingsverzoek">Wijzigingsverzoek</option>
            <option value="besluit">Besluit</option>
            <option value="notitie">Interne notitie</option>
          </select>
        </div>
        <div className="sm:col-span-2">
          <Label htmlFor="subject" hint="optioneel">Onderwerp</Label>
          <input id="subject" name="subject" className={inputCls} />
        </div>
        <div>
          <Label htmlFor="occurredAt">Wanneer</Label>
          <input id="occurredAt" name="occurredAt" type="date" defaultValue={todayIso()} className={inputCls} />
        </div>
      </div>
      <div>
        <Label htmlFor="body">Bericht of samenvatting</Label>
        <textarea id="body" name="body" rows={6} required value={body} onChange={(e) => setBody(e.target.value)} placeholder="Plak hier de mail of het WhatsApp-bericht, of vat het gesprek samen." className={textareaCls} />
        <p className="mt-1 text-xs text-muted">Tip: selecteer een zin in het bericht en klik op &ldquo;Selectie als actie&rdquo;.</p>
      </div>

      <fieldset className="space-y-2">
        <legend className="mb-1 text-sm font-medium">Opvolging</legend>
        {rows.map((r, i) => (
          <div key={i} className="grid gap-2 rounded-md border border-line bg-surface p-2 sm:grid-cols-[130px_1fr_160px_140px_auto]">
            <select aria-label="Soort opvolging" value={r.type === "afspraak" ? "afspraak" : r.kind} onChange={(e) => (e.target.value === "afspraak" ? update(i, { type: "afspraak" }) : update(i, { type: "werkitem", kind: e.target.value as Row["kind"] }))} className={inputCls}>
              <option value="verzoek">Verzoek</option>
              <option value="taak">Taak</option>
              <option value="toezegging">Toezegging</option>
              <option value="klantverzoek">Klantverzoek</option>
              <option value="afspraak">Afspraak</option>
            </select>
            <input aria-label="Omschrijving" required value={r.title} onChange={(e) => update(i, { title: e.target.value })} placeholder="Wat moet er gebeuren" className={inputCls} />
            {r.type === "werkitem" ? (
              <>
                <select aria-label="Verantwoordelijke" required value={r.assigneeId} onChange={(e) => update(i, { assigneeId: e.target.value })} className={inputCls}>
                  <option value="" disabled>Wie</option>
                  {employees.map((e) => <option key={e.id} value={e.id}>{e.id === me ? `${e.name} (ik)` : e.name}</option>)}
                </select>
                <input aria-label="Deadline" type="date" required value={r.dueDate} onChange={(e) => update(i, { dueDate: e.target.value })} className={inputCls} />
              </>
            ) : (
              <select aria-label="Binnen scope" value={r.inScope} onChange={(e) => update(i, { inScope: e.target.value as Row["inScope"] })} className={`${inputCls} sm:col-span-2`}>
                <option value="onbekend">Scope nog onbekend</option>
                <option value="ja">Binnen offerte</option>
                <option value="nee">Meerwerk</option>
              </select>
            )}
            <button type="button" className="justify-self-end rounded-sm p-1.5 text-muted hover:text-danger" aria-label="Opvolging verwijderen" onClick={() => setRows((x) => x.filter((_, j) => j !== i))}>
              <Trash2 size={16} />
            </button>
          </div>
        ))}
        <div className="flex flex-wrap gap-2">
          <Button type="button" size="sm" onClick={() => addRow()}><Plus size={14} /> Opvolging</Button>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              const ta = document.getElementById("body") as HTMLTextAreaElement | null;
              const sel = ta ? ta.value.slice(ta.selectionStart, ta.selectionEnd).trim() : "";
              addRow(sel.slice(0, 200));
            }}
          >
            Selectie als actie
          </Button>
        </div>
        {rows.length === 0 && (
          <label className="flex items-center gap-2 text-sm text-muted">
            <input type="checkbox" name="noAction" /> Geen actie nodig
          </label>
        )}
      </fieldset>
      <ErrorText>{error}</ErrorText>
      <Button type="submit" variant="primary" disabled={pending}>
        Vastleggen{rows.length ? ` met ${rows.length} opvolging${rows.length > 1 ? "en" : ""}` : ""}
      </Button>
    </form>
  );
}
