"use client";

import { useState } from "react";
import { authClient } from "@/lib/auth-client";
import { Button, ErrorText, inputCls, Label } from "@/components/ui";

export function LoginForm({ initialError }: { initialError?: string }) {
  const [error, setError] = useState(initialError);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError(undefined);
    const fd = new FormData(e.currentTarget);
    const res = await authClient.signIn.email({
      email: String(fd.get("email")),
      password: String(fd.get("password")),
      rememberMe: fd.get("remember") === "on",
    });
    if (res.error) {
      setBusy(false);
      setError(res.error.status === 429 ? "Te veel pogingen. Probeer het over 15 minuten opnieuw." : "E-mailadres of wachtwoord klopt niet.");
      return;
    }
    if ((res.data as { twoFactorRedirect?: boolean } | null)?.twoFactorRedirect) {
      window.location.assign("/login/verificatie");
      return;
    }
    window.location.assign("/");
  }

  return (
    <form onSubmit={onSubmit} className="space-y-3">
      <div>
        <Label htmlFor="email">E-mailadres</Label>
        <input id="email" name="email" type="email" autoComplete="username" required className={inputCls} />
      </div>
      <div>
        <Label htmlFor="password">Wachtwoord</Label>
        <input id="password" name="password" type="password" autoComplete="current-password" required className={inputCls} />
      </div>
      <label className="flex items-center gap-2 text-sm text-muted">
        <input type="checkbox" name="remember" defaultChecked /> Ingelogd blijven op dit apparaat
      </label>
      <ErrorText>{error}</ErrorText>
      <Button type="submit" variant="primary" className="w-full" disabled={busy}>
        {busy ? "Bezig..." : "Inloggen"}
      </Button>
    </form>
  );
}
