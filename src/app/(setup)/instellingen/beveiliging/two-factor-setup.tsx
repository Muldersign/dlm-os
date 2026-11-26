"use client";

import { useState } from "react";
import QRCode from "qrcode";
import { authClient } from "@/lib/auth-client";
import { Button, ErrorText, inputCls, Label } from "@/components/ui";

export function TwoFactorSetup({ required }: { required: boolean }) {
  const [step, setStep] = useState<"password" | "scan">("password");
  const [qr, setQr] = useState<string>();
  const [secret, setSecret] = useState<string>();
  const [codes, setCodes] = useState<string[]>([]);
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  async function start(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError(undefined);
    const password = String(new FormData(e.currentTarget).get("password"));
    const res = await authClient.twoFactor.enable({ password });
    setBusy(false);
    if (res.error || !res.data || !("totpURI" in res.data)) return setError("Wachtwoord klopt niet.");
    setQr(await QRCode.toDataURL(res.data.totpURI, { margin: 1, width: 180 }));
    setSecret(new URL(res.data.totpURI).searchParams.get("secret") ?? undefined);
    setCodes(res.data.backupCodes);
    setStep("scan");
  }

  async function verify(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError(undefined);
    const code = String(new FormData(e.currentTarget).get("code")).replace(/\s/g, "");
    const res = await authClient.twoFactor.verifyTotp({ code });
    setBusy(false);
    if (res.error) return setError("Deze code klopt niet. Controleer de tijd op je telefoon en probeer opnieuw.");
    window.location.assign("/");
  }

  if (step === "password")
    return (
      <form onSubmit={start} className="space-y-3">
        <p className="text-sm text-muted">
          Je hebt een authenticator-app nodig, zoals Microsoft Authenticator, Google Authenticator of 1Password.
          {required ? "" : " (In deze omgeving is het optioneel.)"}
        </p>
        <div>
          <Label htmlFor="password">Bevestig je wachtwoord</Label>
          <input id="password" name="password" type="password" autoComplete="current-password" required className={inputCls} />
        </div>
        <ErrorText>{error}</ErrorText>
        <Button type="submit" variant="primary" disabled={busy}>
          Tweestapsverificatie instellen
        </Button>
      </form>
    );

  return (
    <form onSubmit={verify} className="space-y-4">
      <ol className="list-decimal space-y-3 pl-4 text-sm">
        <li>
          Scan deze code met je authenticator-app.
          {qr && <img src={qr} alt="QR-code voor tweestapsverificatie" width={180} height={180} className="mt-2 rounded-sm border border-line" />}
          {secret && (
            <p className="mt-1 text-xs text-muted">
              Lukt scannen niet? Vul handmatig in: <code className="select-all">{secret}</code>
            </p>
          )}
        </li>
        <li>
          Bewaar deze herstelcodes op een veilige plek (bijvoorbeeld in de wachtwoordkluis). Elke code werkt één keer.
          <div className="mt-2 grid grid-cols-2 gap-1 rounded-sm bg-surface-muted p-2 font-mono text-xs select-all">
            {codes.map((c) => (
              <span key={c}>{c}</span>
            ))}
          </div>
        </li>
        <li>
          <Label htmlFor="code">Vul de code uit de app in</Label>
          <input id="code" name="code" inputMode="numeric" autoComplete="one-time-code" required className={inputCls} />
        </li>
      </ol>
      <ErrorText>{error}</ErrorText>
      <Button type="submit" variant="primary" disabled={busy}>
        Activeren
      </Button>
    </form>
  );
}
