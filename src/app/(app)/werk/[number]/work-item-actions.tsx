"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ACTION_LABELS, type Action, type WorkItemKind } from "@/domain/work-items/rules";
import { Button, ErrorText, inputCls, Label, textareaCls } from "@/components/ui";
import { actOnWorkItemAction, updateDueDateAction } from "../../actions";

/** Acties die extra invoer vragen. */
const NEEDS_INPUT: Partial<Record<Action, true>> = {
  accepteren: true,
  info_vragen: true,
  afwijzen: true,
  deadline_voorstellen: true,
  opleveren: true,
  afronden: true,
  goedkeuren: true,
  correcties_vragen: true,
  blokkeren: true,
  annuleren: true,
};

const PRIMARY: Action[] = ["accepteren", "info_geleverd", "deadline_akkoord", "starten", "opleveren", "goedkeuren", "afronden", "deblokkeren"];

export function WorkItemActions({
  number,
  version,
  kind,
  actions,
  employees,
  hasClient,
  dueDate,
  proposedDueDate,
  canEditDue,
}: {
  number: number;
  version: number;
  kind: WorkItemKind;
  actions: Action[];
  employees: { id: string; name: string }[];
  hasClient: boolean;
  dueDate: string;
  proposedDueDate: string | null;
  canEditDue: boolean;
}) {
  const router = useRouter();
  const [open, setOpen] = useState<Action | "deadline" | null>(null);
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();

  function submit(action: Action, fd?: FormData) {
    setError(undefined);
    start(async () => {
      const get = (k: string) => (fd?.get(k) ? String(fd.get(k)) : null);
      const minutes = get("minutes") ? Math.round(Number(get("minutes"))) : null;
      const res = await actOnWorkItemAction({
        number,
        action,
        expectedVersion: version,
        note: get("note"),
        proposedDueDate: get("proposedDueDate"),
        expectedDoneOn: get("expectedDoneOn"),
        deliveryProof: get("deliveryProof"),
        blockedReason: get("blockedReason"),
        blockedResolverId: get("blockedResolverId"),
        minutes: minutes && minutes > 0 ? minutes : null,
      });
      if (!res.ok) return setError(res.error);
      setOpen(null);
      router.refresh();
    });
  }

  if (!actions.length && !canEditDue) return null;

  return (
    <div className="border-b border-line px-4 py-3 md:px-6">
      <div className="flex flex-wrap gap-2">
        {actions.map((a) => (
          <Button
            key={a}
            variant={PRIMARY.includes(a) && (open === null || open === a) ? "primary" : a === "afwijzen" || a === "annuleren" ? "danger" : "secondary"}
            disabled={pending}
            aria-expanded={NEEDS_INPUT[a] ? open === a : undefined}
            onClick={() => (NEEDS_INPUT[a] ? setOpen(open === a ? null : a) : submit(a))}
          >
            {ACTION_LABELS[a]}
          </Button>
        ))}
        {canEditDue && (
          <Button variant="ghost" onClick={() => setOpen(open === "deadline" ? null : "deadline")} disabled={pending}>
            Deadline wijzigen
          </Button>
        )}
      </div>

      {open && (
        <form
          className="mt-3 max-w-xl space-y-3 rounded-md border border-line bg-surface-muted p-3"
          onSubmit={(e) => {
            e.preventDefault();
            const fd = new FormData(e.currentTarget);
            if (open === "deadline") {
              start(async () => {
                const res = await updateDueDateAction({ number, dueDate: String(fd.get("dueDate")), expectedVersion: version });
                if (!res.ok) return setError(res.error);
                setOpen(null);
                router.refresh();
              });
            } else submit(open, fd);
          }}
        >
          {open === "accepteren" && (
            <div>
              <Label htmlFor="expectedDoneOn" hint="optioneel">Wanneer verwacht je klaar te zijn?</Label>
              <input id="expectedDoneOn" name="expectedDoneOn" type="date" defaultValue={dueDate} className={inputCls} />
            </div>
          )}
          {(open === "info_vragen" || open === "afwijzen" || open === "correcties_vragen" || open === "annuleren") && (
            <div>
              <Label htmlFor="note">
                {open === "info_vragen" ? "Welke informatie heb je nodig?" : open === "afwijzen" ? "Waarom wijs je dit af?" : open === "correcties_vragen" ? "Wat moet er anders?" : "Reden (optioneel)"}
              </Label>
              <textarea id="note" name="note" rows={3} required={open !== "annuleren"} className={textareaCls} autoFocus />
            </div>
          )}
          {open === "deadline_voorstellen" && (
            <>
              <div>
                <Label htmlFor="proposedDueDate">Nieuwe deadline</Label>
                <input id="proposedDueDate" name="proposedDueDate" type="date" required min={new Date().toISOString().slice(0, 10)} className={inputCls} />
              </div>
              <div>
                <Label htmlFor="note" hint="optioneel">Toelichting</Label>
                <textarea id="note" name="note" rows={2} className={textareaCls} />
              </div>
            </>
          )}
          {open === "opleveren" && (
            <div>
              <Label htmlFor="deliveryProof" hint={kind === "overdracht" ? "verplicht" : "optioneel"}>Opleverbewijs: link naar preview, bestand of korte beschrijving</Label>
              <textarea id="deliveryProof" name="deliveryProof" rows={2} required={kind === "overdracht"} className={textareaCls} autoFocus />
            </div>
          )}
          {(open === "opleveren" || open === "afronden") && hasClient && (
            <div className="max-w-40">
              <Label htmlFor="minutes" hint="optioneel">Tijd besteed (minuten)</Label>
              <input id="minutes" name="minutes" type="number" min={1} max={1440} step={1} className={inputCls} />
            </div>
          )}
          {open === "goedkeuren" && <p className="text-sm">Je bevestigt dat het resultaat voldoet aan wat is afgesproken.</p>}
          {open === "blokkeren" && (
            <>
              <div>
                <Label htmlFor="blockedReason">Wat blokkeert?</Label>
                <input id="blockedReason" name="blockedReason" required className={inputCls} autoFocus />
              </div>
              <div>
                <Label htmlFor="blockedResolverId">Wie moet het oplossen?</Label>
                <select id="blockedResolverId" name="blockedResolverId" required className={inputCls} defaultValue="">
                  <option value="" disabled>Kies een collega</option>
                  {employees.map((e) => (
                    <option key={e.id} value={e.id}>{e.name}</option>
                  ))}
                </select>
              </div>
            </>
          )}
          {open === "deadline" && (
            <div>
              <Label htmlFor="dueDate">Deadline</Label>
              <input id="dueDate" name="dueDate" type="date" defaultValue={proposedDueDate ?? dueDate} required className={inputCls} />
            </div>
          )}
          <ErrorText>{error}</ErrorText>
          <div className="flex gap-2">
            <Button type="submit" variant={open === "afwijzen" || open === "annuleren" ? "danger" : "primary"} disabled={pending}>
              {open === "deadline" ? "Opslaan" : ACTION_LABELS[open]}
            </Button>
            <Button type="button" variant="ghost" onClick={() => setOpen(null)}>
              Annuleren
            </Button>
          </div>
        </form>
      )}
      {!open && <div className="mt-2"><ErrorText>{error}</ErrorText></div>}
    </div>
  );
}
