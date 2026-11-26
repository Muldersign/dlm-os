"use client";

import { useState, useTransition } from "react";
import { Button, ErrorText, inputCls, Label } from "@/components/ui";
import { createClientAction } from "../../actions";

export function NewClientForm({ employees, me }: { employees: { id: string; name: string }[]; me: string }) {
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();
  const [code, setCode] = useState("");
  const [touched, setTouched] = useState(false);

  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        start(async () => {
          const res = await createClientAction({
            name: String(fd.get("name")),
            shortCode: String(fd.get("shortCode")),
            projectManagerId: String(fd.get("pm")),
            website: String(fd.get("website") ?? ""),
          });
          if (res && !res.ok) setError(res.error);
        });
      }}
    >
      <div>
        <Label htmlFor="name">Bedrijfsnaam</Label>
        <input
          id="name"
          name="name"
          required
          autoFocus
          className={inputCls}
          onChange={(e) => {
            if (!touched)
              setCode(
                e.target.value
                  .split(/\s+/)
                  .filter(Boolean)
                  .map((w) => w[0])
                  .join("")
                  .toUpperCase()
                  .replace(/[^A-Z0-9]/g, "")
                  .slice(0, 6),
              );
          }}
        />
      </div>
      <div>
        <Label htmlFor="shortCode" hint="voor snelinvoer, bijvoorbeeld JAV">Afkorting</Label>
        <input
          id="shortCode"
          name="shortCode"
          required
          value={code}
          onChange={(e) => {
            setTouched(true);
            setCode(e.target.value.toUpperCase());
          }}
          pattern="[A-Za-z0-9\-]{2,12}"
          className={`${inputCls} max-w-40 uppercase`}
        />
      </div>
      <div>
        <Label htmlFor="pm">Projectmanager</Label>
        <select id="pm" name="pm" defaultValue={me} required className={inputCls}>
          {employees.map((e) => (
            <option key={e.id} value={e.id}>{e.name}</option>
          ))}
        </select>
      </div>
      <div>
        <Label htmlFor="website" hint="optioneel">Website</Label>
        <input id="website" name="website" type="url" placeholder="https://" className={inputCls} />
      </div>
      <ErrorText>{error}</ErrorText>
      <Button type="submit" variant="primary" disabled={pending}>Klant aanmaken</Button>
    </form>
  );
}
