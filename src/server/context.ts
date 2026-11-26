import "server-only";
import { cache } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { auth } from "@/server/auth/auth";
import { db } from "@/server/db";
import { employees } from "@/server/db/schema";
import type { Actor } from "@/server/policy";

/** Verplichte 2FA (SECURITY §1). Alleen uit te zetten in ontwikkel- of testomgeving. */
export const REQUIRE_2FA = process.env.REQUIRE_2FA !== "false";

export const getSession = cache(async () => auth.api.getSession({ headers: await headers() }));

/** Huidige medewerker of redirect naar login. Gebruik in elke beveiligde pagina en actie. */
export const requireActor = cache(async (opts: { allowWithout2fa?: boolean } = {}): Promise<Actor> => {
  const session = await getSession();
  if (!session) redirect("/login");
  const [employee] = await db.select().from(employees).where(eq(employees.userId, session.user.id)).limit(1);
  if (!employee || !employee.isActive) redirect("/login?fout=inactief");
  if (REQUIRE_2FA && !session.user.twoFactorEnabled && !opts.allowWithout2fa) redirect("/instellingen/beveiliging?verplicht=1");
  return {
    employeeId: employee.id,
    userId: session.user.id,
    name: employee.name,
    initials: employee.initials,
    roles: employee.roles,
    isManagement: employee.roles.includes("management") || employee.roles.includes("beheerder"),
    isAdmin: employee.roles.includes("beheerder"),
  };
});
