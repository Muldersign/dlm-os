/**
 * Medewerkeraccount aanmaken (er is geen openbare registratie).
 *
 *   pnpm user:create --email serena@deleomedia.nl --name "Serena De Leo" \
 *     --initials SL --functie "Founder" --rollen beheerder,management
 *
 * Toont een tijdelijk wachtwoord. Bij de eerste keer inloggen stelt de
 * medewerker verplicht tweestapsverificatie in.
 */
import { randomBytes, randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { hashPassword } from "better-auth/crypto";
import { db, pool } from "../src/server/db";
import { account, employees, user } from "../src/server/db/schema";

function arg(name: string) {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 ? process.argv[i + 1] : undefined;
}

async function main() {
  const email = arg("email")?.toLowerCase();
  const name = arg("name");
  if (!email || !name) throw new Error("Gebruik: --email <adres> --name <naam> [--initials XX] [--functie ...] [--rollen beheerder,management,medewerker]");
  const initials = arg("initials") ?? name.split(" ").filter(Boolean).map((p) => p[0]).join("").slice(0, 2).toUpperCase();
  const roles = (arg("rollen") ?? "medewerker").split(",").map((r) => r.trim()) as ("beheerder" | "management" | "medewerker")[];
  const allowed = ["beheerder", "management", "medewerker"];
  if (roles.some((r) => !allowed.includes(r))) throw new Error(`Rollen: ${allowed.join(", ")}`);

  const [exists] = await db.select().from(user).where(eq(user.email, email));
  if (exists) throw new Error(`Er bestaat al een account voor ${email}.`);

  const password = randomBytes(12).toString("base64url");
  const [u] = await db.insert(user).values({ id: randomUUID(), name, email, emailVerified: true }).returning();
  await db.insert(account).values({ id: randomUUID(), accountId: u.id, providerId: "credential", userId: u.id, password: await hashPassword(password) });
  await db.insert(employees).values({ userId: u.id, name, initials, jobTitle: arg("functie") ?? null, roles });
  console.log(`Account aangemaakt voor ${name} <${email}>.`);
  console.log(`Tijdelijk wachtwoord: ${password}`);
  console.log("Geef dit persoonlijk door (niet via mail of WhatsApp). Bij eerste login volgt tweestapsverificatie.");
}

main()
  .catch((e) => {
    console.error(e.message ?? e);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
