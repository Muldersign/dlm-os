"use client";

import { useState } from "react";
import { authClient } from "@/lib/auth-client";
import { Button, ErrorText, inputCls, Label } from "@/components/ui";

export default function VerifyPage() {
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [backup, setBackup] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError(undefined);
    const code = String(new FormData(e.currentTarget).get("code")).replace(/\s/g, "");
    const res = backup
      ? await authClient.twoFactor.verifyBackupCode({ code, trustDevice: true })
      : await authClient.twoFactor.verifyTotp({ code, trustDevice: true });
    if (res.error) {
      setBusy(false);
      setError("Deze code klopt niet of is verlopen.");
      return;
    }
    window.location.assign("/");
  }

  return (
    <main className="flex min-h-dvh items-center justify-center px-4">
      <form onSubmit={onSubmit} className="w-full max-w-sm space-y-3 rounded-lg border border-line bg-surface p-6">
        <h1 className="text-lg font-semibold">Tweestapsverificatie</h1>
        <p className="text-sm text-muted">
          {backup ? "Vul een van je herstelcodes in." : "Vul de 6-cijferige code uit je authenticator-app in."}
        </p>
        <div>
          <Label htmlFor="code">Code</Label>
          <input id="code" name="code" inputMode={backup ? "text" : "numeric"} autoComplete="one-time-code" autoFocus required className={inputCls} />
        </div>
        <ErrorText>{error}</ErrorText>
        <Button type="submit" variant="primary" className="w-full" disabled={busy}>
          Bevestigen
        </Button>
        <button type="button" className="text-sm text-muted underline" onClick={() => setBackup((b) => !b)}>
          {backup ? "Code uit app gebruiken" : "Herstelcode gebruiken"}
        </button>
      </form>
    </main>
  );
}
