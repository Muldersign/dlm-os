import type { Metadata } from "next";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Inloggen" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ fout?: string }> }) {
  const { fout } = await searchParams;
  return (
    <main className="flex min-h-dvh items-center justify-center px-4">
      <div className="w-full max-w-sm rounded-lg border border-line bg-surface p-6">
        <div className="mb-5 flex items-center gap-2">
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-brand text-sm font-semibold text-white">D</span>
          <span className="text-lg font-semibold">De Leo Media OS</span>
        </div>
        <LoginForm initialError={fout === "inactief" ? "Dit account is niet actief. Neem contact op met een beheerder." : undefined} />
      </div>
    </main>
  );
}
