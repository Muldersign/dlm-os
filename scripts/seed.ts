/**
 * Basisinrichting + testdata voor ontwikkeling.
 *
 *   pnpm db:seed            instellingen (velden, diensten) + team + testklanten
 *   pnpm db:seed --config   alleen instellingen (veilig voor productie)
 *
 * Testklanten zijn herkenbaar aan "TEST ·" en is_test_data = true.
 * Medewerkeraccounts krijgen het wachtwoord uit SEED_PASSWORD (alleen ontwikkeling).
 */

import { randomUUID } from "node:crypto";
import { and, eq, isNull, sql } from "drizzle-orm";
import { hashPassword } from "better-auth/crypto";
import { db, pool } from "../src/server/db";
import {
  account,
  clients,
  clientServices,
  clientTeamMembers,
  contacts,
  employees,
  fieldDefinitions,
  serviceTypes,
  user,
} from "../src/server/db/schema";

const onlyConfig = process.argv.includes("--config");

const SERVICES = [
  { name: "Websiteontwikkeling", discipline: "web", billingModel: "eenmalig" },
  { name: "Websiteonderhoud", discipline: "web", billingModel: "maand" },
  { name: "Hosting", discipline: "web", billingModel: "jaar" },
  { name: "SEO/GEO", discipline: "seo", billingModel: "eenmalig" },
  { name: "Google Ads", discipline: "ads", billingModel: "maand" },
  { name: "Meta Ads", discipline: "ads", billingModel: "maand" },
  { name: "Socialmediabeheer", discipline: "social", billingModel: "maand" },
  { name: "Contentcreatie", discipline: "social", billingModel: "maand" },
  { name: "Fotografie", discipline: "foto_video", billingModel: "eenmalig" },
  { name: "Videografie", discipline: "foto_video", billingModel: "eenmalig" },
  { name: "Grafische vormgeving", discipline: "design", billingModel: "eenmalig" },
  { name: "Branding", discipline: "design", billingModel: "eenmalig" },
];

type F = { section: string; key: string; label: string; type?: string; required?: boolean; help?: string; options?: string[] };

const KLANTKAART: F[] = [
  { section: "Bedrijf", key: "activiteiten", label: "Wat doet het bedrijf", type: "textarea" },
  { section: "Bedrijf", key: "producten", label: "Producten en diensten", type: "textarea" },
  { section: "Bedrijf", key: "concurrenten", label: "Concurrenten", type: "textarea" },
  { section: "Bedrijf", key: "usps", label: "Unique selling points", type: "textarea" },
  { section: "Bedrijf", key: "bedrijfsdoelen", label: "Bedrijfsdoelstellingen", type: "textarea" },
  { section: "Marketing", key: "doelgroepen", label: "Doelgroepen", type: "textarea" },
  { section: "Marketing", key: "marketingdoelen", label: "Marketingdoelstellingen", type: "textarea" },
  { section: "Marketing", key: "positionering", label: "Positionering", type: "textarea" },
  { section: "Marketing", key: "tone_of_voice", label: "Tone of voice", type: "textarea" },
  { section: "Marketing", key: "aanspreekvorm", label: "Aanspreekvorm", type: "select", options: ["je/jij", "u", "afhankelijk van kanaal"] },
  { section: "Marketing", key: "kernboodschappen", label: "Kernboodschappen", type: "textarea" },
  { section: "Marketing", key: "zoekwoorden", label: "Belangrijke zoekwoorden", type: "textarea" },
  { section: "Marketing", key: "conversiedoelen", label: "Conversiedoelstellingen", type: "textarea" },
  { section: "Marketing", key: "vermijden", label: "Onderwerpen die vermeden moeten worden", type: "textarea" },
  { section: "Huisstijl", key: "kleuren", label: "Kleuren" },
  { section: "Huisstijl", key: "lettertypen", label: "Lettertypen" },
  { section: "Huisstijl", key: "huisstijl_link", label: "Huisstijlhandboek of map", type: "url" },
  { section: "Huisstijl", key: "beeldrichtlijnen", label: "Foto- en beeldrichtlijnen", type: "textarea" },
  { section: "Intern", key: "gevoeligheden", label: "Klantgevoeligheden", type: "textarea" },
  { section: "Intern", key: "verwachtingen", label: "Gewekte verwachtingen", type: "textarea" },
];

/** Startklaar voor elke dienst (DEC-008): inhoud geaccordeerde offerte. */
const STARTKLAAR_ALGEMEEN: F[] = [
  { section: "Offerte", key: "offerte_akkoord", label: "Geaccordeerde offerte (link + datum akkoord)", required: true },
  { section: "Offerte", key: "inbegrepen", label: "Wat is inbegrepen per dienst", type: "textarea", required: true },
  { section: "Offerte", key: "bedragen", label: "Afgesproken bedragen en facturatiemoment", type: "textarea", required: true },
  { section: "Offerte", key: "startdatum", label: "Gewenste startdatum en klantdeadline", required: true },
  { section: "Offerte", key: "primair_contact", label: "Primaire contactpersoon bevestigd", type: "check", required: true },
];

const DIENST: Record<string, F[]> = {
  Websiteontwikkeling: [
    { section: "Toegangen", key: "web_hosting", label: "Toegang hosting en domein ontvangen", type: "check", required: true, help: "Wachtwoord in de kluis, niet hier." },
    { section: "Toegangen", key: "web_wp", label: "WordPress-beheer (indien bestaande site)", type: "check" },
    { section: "Briefing", key: "web_paginas", label: "Pagina's uit offerte / sitemap", type: "textarea", required: true },
    { section: "Briefing", key: "web_logo", label: "Logo en huisstijlbestanden ontvangen", type: "check", required: true },
    { section: "Briefing", key: "web_referenties", label: "Referentiewebsites", type: "textarea", required: true },
    { section: "Briefing", key: "web_functionaliteiten", label: "Functionaliteiten (formulieren, koppelingen)", type: "textarea" },
  ],
  "Google Ads": [
    { section: "Toegangen", key: "gads_account", label: "Toegang Google Ads-account", type: "check", required: true },
    { section: "Toegangen", key: "gads_ga4", label: "Toegang Google Analytics / Tag Manager", type: "check" },
    { section: "Briefing", key: "gads_budget", label: "Maandbudget advertenties", required: true },
    { section: "Briefing", key: "gads_doel", label: "Campagnedoel en conversiedoel", type: "textarea", required: true },
  ],
  "Meta Ads": [
    { section: "Toegangen", key: "meta_bm", label: "Toegang Meta Business Manager", type: "check", required: true },
    { section: "Briefing", key: "meta_budget", label: "Maandbudget advertenties", required: true },
    { section: "Briefing", key: "meta_doel", label: "Campagnedoel en doelgroep", type: "textarea", required: true },
  ],
  "SEO/GEO": [
    { section: "Toegangen", key: "seo_gsc", label: "Toegang Google Search Console", type: "check", required: true },
    { section: "Toegangen", key: "seo_ga4", label: "Toegang Google Analytics 4", type: "check", required: true },
    { section: "Briefing", key: "seo_zoekwoorden", label: "Focuszoekwoorden en regio's", type: "textarea", required: true },
    { section: "Briefing", key: "seo_doel", label: "Doel van de opdracht (nulmeting, posities, GEO)", type: "textarea", required: true },
  ],
  Socialmediabeheer: [
    { section: "Toegangen", key: "social_toegang", label: "Toegang Facebook en Instagram", type: "check", required: true },
    { section: "Briefing", key: "social_kanalen", label: "Kanalen en frequentie uit offerte", required: true },
    { section: "Briefing", key: "social_pijlers", label: "Contentpijlers", type: "textarea" },
  ],
  Fotografie: [
    { section: "Briefing", key: "foto_locatie", label: "Locatie en datum", required: true },
    { section: "Briefing", key: "foto_shotlist", label: "Shotlist of draaiboek", type: "textarea", required: true },
    { section: "Briefing", key: "foto_gebruik", label: "Gebruiksdoel", required: true },
  ],
  "Grafische vormgeving": [
    { section: "Briefing", key: "design_formaten", label: "Gewenste formaten en oplevering", type: "textarea", required: true },
    { section: "Briefing", key: "design_bestanden", label: "Logo en huisstijlbestanden ontvangen", type: "check", required: true },
  ],
};

const TEAM = [
  { name: "Serena De Leo", initials: "SL", jobTitle: "Founder", roles: ["beheerder", "management"], disciplines: ["management", "sales"] },
  { name: "Arshed Al Sawad", initials: "AS", jobTitle: "Co-founder & dronepiloot", roles: ["management"], disciplines: ["management", "administratie", "foto_video"] },
  { name: "Rianne Schaper", initials: "RS", jobTitle: "Online marketeer", roles: ["medewerker"], disciplines: ["pm", "online_marketing"] },
  { name: "Remke Huisman", initials: "RH", jobTitle: "Online marketeer", roles: ["medewerker"], disciplines: ["pm", "online_marketing"] },
  { name: "Glenn Mulder", initials: "GM", jobTitle: "Webdesigner", roles: ["beheerder", "medewerker"], disciplines: ["web"] },
  { name: "Dean Vermaas", initials: "DV", jobTitle: "Advertising specialist", roles: ["medewerker"], disciplines: ["ads"] },
  { name: "Isabel Redelaar", initials: "IR", jobTitle: "Grafisch vormgever", roles: ["medewerker"], disciplines: ["design"] },
  { name: "Julia Bolk", initials: "JB", jobTitle: "Content creator", roles: ["medewerker"], disciplines: ["social"] },
  { name: "Isa van der Laan", initials: "IL", jobTitle: "Content creator", roles: ["medewerker"], disciplines: ["social"] },
] as const;

const emailFor = (name: string) =>
  name.split(" ")[0].toLowerCase().replace(/[^a-z]/g, "") + "@dlm-os.test";

async function upsertFields(scope: string, list: F[], serviceTypeId: string | null) {
  let sort = 0;
  for (const f of list) {
    sort += 10;
    const existing = await db
      .select({ id: fieldDefinitions.id })
      .from(fieldDefinitions)
      .where(
        and(
          eq(fieldDefinitions.scope, scope),
          eq(fieldDefinitions.key, f.key),
          serviceTypeId ? eq(fieldDefinitions.serviceTypeId, serviceTypeId) : isNull(fieldDefinitions.serviceTypeId),
        ),
      );
    if (existing.length) continue;
    await db.insert(fieldDefinitions).values({
      scope,
      section: f.section,
      key: f.key,
      label: f.label,
      help: f.help ?? null,
      type: f.type ?? "text",
      options: f.options ?? null,
      required: f.required ?? false,
      serviceTypeId,
      sort,
    });
  }
}

async function seedConfig() {
  for (const s of SERVICES) await db.insert(serviceTypes).values(s).onConflictDoNothing();
  const types = await db.select().from(serviceTypes);
  await upsertFields("klantkaart", KLANTKAART, null);
  await upsertFields("startklaar", STARTKLAAR_ALGEMEEN, null);
  for (const [name, list] of Object.entries(DIENST)) {
    const t = types.find((x) => x.name === name);
    if (t) await upsertFields("dienst", list, t.id);
  }
  console.log(`Instellingen: ${types.length} diensten, velden bijgewerkt.`);
}

async function seedTeam() {
  const password = process.env.SEED_PASSWORD ?? "dlm-ontwikkel-2026";
  const hash = await hashPassword(password);
  const ids: Record<string, string> = {};
  for (const m of TEAM) {
    const email = emailFor(m.name);
    let [u] = await db.select().from(user).where(eq(user.email, email));
    if (!u) {
      [u] = await db.insert(user).values({ id: randomUUID(), name: m.name, email, emailVerified: true }).returning();
      await db.insert(account).values({ id: randomUUID(), accountId: u.id, providerId: "credential", userId: u.id, password: hash });
    }
    let [e] = await db.select().from(employees).where(eq(employees.userId, u.id));
    if (!e)
      [e] = await db
        .insert(employees)
        .values({ userId: u.id, name: m.name, initials: m.initials, jobTitle: m.jobTitle, roles: [...m.roles], disciplines: [...m.disciplines], contractHoursPerWeek: 32, isTestData: true })
        .returning();
    ids[m.name.split(" ")[0]] = e.id;
  }
  console.log(`Team: ${TEAM.length} accounts (wachtwoord: ${password}, e-mail voornaam@dlm-os.test).`);
  return ids;
}

async function seedTestClients(ids: Record<string, string>) {
  const types = Object.fromEntries((await db.select().from(serviceTypes)).map((t) => [t.name, t.id]));
  const make = async (
    name: string,
    shortCode: string,
    pm: string,
    status: "actief" | "onboarding",
    services: { type: string; status: "actief" | "opgeleverd" | "gepland"; specialist?: string }[],
  ) => {
    const [exists] = await db.select().from(clients).where(sql`lower(${clients.shortCode}) = lower(${shortCode})`);
    if (exists) return exists;
    const [c] = await db.insert(clients).values({ name, shortCode, status, isTestData: true }).returning();
    await db.insert(clientTeamMembers).values({ clientId: c.id, employeeId: ids[pm], role: "projectmanager" });
    await db.insert(contacts).values({ clientId: c.id, name: "Testcontact", role: "Eigenaar", email: "contact@voorbeeld.test", isPrimary: true });
    for (const s of services) {
      const [cs] = await db.insert(clientServices).values({ clientId: c.id, serviceTypeId: types[s.type], status: s.status }).returning();
      if (s.specialist) await db.insert(clientTeamMembers).values({ clientId: c.id, employeeId: ids[s.specialist], role: "specialist", clientServiceId: cs.id });
    }
    return c;
  };
  await make("TEST · JAV", "JAV", "Rianne", "actief", [
    { type: "Websiteontwikkeling", status: "opgeleverd", specialist: "Glenn" },
    { type: "Google Ads", status: "actief", specialist: "Dean" },
    { type: "SEO/GEO", status: "gepland", specialist: "Glenn" },
  ]);
  await make("TEST · A7 Carwash", "A7", "Remke", "actief", [
    { type: "Websiteonderhoud", status: "actief", specialist: "Glenn" },
    { type: "Meta Ads", status: "actief", specialist: "Dean" },
    { type: "Socialmediabeheer", status: "actief", specialist: "Julia" },
  ]);
  await make("TEST · Bakkerij De Korst", "KORST", "Rianne", "onboarding", [{ type: "Websiteontwikkeling", status: "gepland", specialist: "Glenn" }]);
  console.log("Testklanten: JAV, A7, KORST (geen echte voortgang).");
}

async function main() {
  await seedConfig();
  if (!onlyConfig) {
    if (process.env.NODE_ENV === "production") throw new Error("Testdata nooit in productie.");
    const ids = await seedTeam();
    await seedTestClients(ids);
  }
  await pool.end();
}

main().catch(async (e) => {
  console.error(e);
  await pool.end();
  process.exit(1);
});
