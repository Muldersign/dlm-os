import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { twoFactor } from "better-auth/plugins";
import { db } from "@/server/db";
import { account, session, twoFactor as twoFactorTable, user, verification } from "@/server/db/schema";

export const auth = betterAuth({
  appName: "De Leo Media OS",
  database: drizzleAdapter(db, {
    provider: "pg",
    schema: { user, session, account, verification, twoFactor: twoFactorTable },
  }),
  emailAndPassword: {
    enabled: true,
    // Accounts worden door een beheerder aangemaakt, niet via registratie.
    disableSignUp: true,
    minPasswordLength: 12,
  },
  session: {
    expiresIn: 60 * 60 * 24 * 30,
    updateAge: 60 * 60 * 12,
  },
  // Per IP-adres. Een kantoor deelt vaak één IP, daarom niet te laag (SECURITY §1).
  rateLimit: {
    enabled: true,
    window: 60,
    max: 100,
    customRules: {
      "/sign-in/email": { window: 60 * 15, max: Number(process.env.AUTH_SIGNIN_MAX_PER_15M ?? 30) },
      "/two-factor/*": { window: 60 * 15, max: 30 },
    },
  },
  plugins: [twoFactor({ issuer: "De Leo Media OS" }), nextCookies()],
});
