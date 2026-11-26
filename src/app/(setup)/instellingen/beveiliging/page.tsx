import type { Metadata } from "next";
import Link from "next/link";
import { requireActor, getSession, REQUIRE_2FA } from "@/server/context";
import { TwoFactorSetup } from "./two-factor-setup";

export const metadata: Metadata = { title: "Beveiliging" };

export default async function SecurityPage({ searchParams }: { searchParams: Promise<{ verplicht?: string }> }) {
  await requireActor({ allowWithout2fa: true });
  const session = await getSession();
  const enabled = !!session?.user.twoFactorEnabled;
  const { verplicht } = await searchParams;
  return (
    <main className="mx-auto max-w-lg px-4 py-10">
      <h1 className="mb-1 text-xl font-semibold">Beveiliging</h1>
      {verplicht && !enabled && (
        <p className="mb-4 rounded-sm bg-warning-soft px-3 py-2 text-sm text-warning">
          Tweestapsverificatie is verplicht voor iedereen. Stel het eenmalig in om verder te gaan.
        </p>
      )}
      <div className="rounded-lg border border-line bg-surface p-5">
        {enabled ? (
          <div className="space-y-3 text-sm">
            <p>Tweestapsverificatie staat aan voor je account.</p>
            <Link href="/" className="text-brand underline">
              Naar mijn werkplek
            </Link>
          </div>
        ) : (
          <TwoFactorSetup required={REQUIRE_2FA} />
        )}
      </div>
    </main>
  );
}
