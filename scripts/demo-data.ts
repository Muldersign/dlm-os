/**
 * Fictieve demodata bovenop `pnpm db:seed`, voor rondleidingen en screenshots.
 * Gebruikt de echte services, dus alles loopt via dezelfde regels als in de app.
 * Nooit in productie draaien.
 */
import { eq } from "drizzle-orm";
import { db, pool } from "../src/server/db";
import { clients, clientServices, employees, fieldDefinitions, serviceTypes } from "../src/server/db/schema";
import type { Actor } from "../src/server/policy";
import { addAgreement, setClientField } from "../src/server/services/clients";
import { actOnWorkItem, createWorkItem } from "../src/server/services/work-items";
import { createCommunication, createWorkLog } from "../src/server/services/worklog";

if (process.env.NODE_ENV === "production") throw new Error("Geen demodata in productie.");

const day = (offset: number) => {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return d.toISOString().slice(0, 10);
};

async function actor(first: string): Promise<Actor> {
  const all = await db.select().from(employees);
  const e = all.find((x) => x.name.startsWith(first))!;
  return { employeeId: e.id, userId: e.userId, name: e.name, initials: e.initials, roles: e.roles, isManagement: e.roles.includes("management"), isAdmin: e.roles.includes("beheerder") };
}

async function main() {
  const [rianne, glenn, dean, remke, julia] = await Promise.all(["Rianne", "Glenn", "Dean", "Remke", "Julia"].map(actor));
  const byCode = async (c: string) => (await db.select().from(clients).where(eq(clients.shortCode, c)))[0];
  const jav = await byCode("JAV");
  const a7 = await byCode("A7");
  const korst = await byCode("KORST");
  const svc = async (clientId: string, name: string) => {
    const [t] = await db.select().from(serviceTypes).where(eq(serviceTypes.name, name));
    return (await db.select().from(clientServices).where(eq(clientServices.clientId, clientId))).find((s) => s.serviceTypeId === t.id)!;
  };
  const defs = await db.select().from(fieldDefinitions);
  const field = (key: string) => defs.find((d) => d.key === key)!.id;
  const fill = async (a: Actor, clientId: string, key: string, value: string, confirmed = false) =>
    setClientField(a, { clientId, definitionId: field(key), value, confirmed, expectedVersion: null });

  // JAV: klantkaart en SEO-briefing grotendeels ingevuld
  await fill(rianne, jav.id, "activiteiten", "Installatiebedrijf voor warmtepompen en zonnepanelen in Drenthe en Groningen.", true);
  await fill(rianne, jav.id, "doelgroepen", "Huiseigenaren 35-65 jaar met een koopwoning, oriënterend op verduurzaming.", true);
  await fill(rianne, jav.id, "tone_of_voice", "Deskundig en nuchter. Geen verkooppraat, wel concrete besparingen.");
  await fill(rianne, jav.id, "aanspreekvorm", "je/jij", true);
  for (const k of ["offerte_akkoord", "inbegrepen", "bedragen", "startdatum"])
    await fill(rianne, jav.id, k, { offerte_akkoord: "Offerte 2026-118, akkoord 18 november", inbegrepen: "SEO/GEO: nulmeting, zoekwoordenonderzoek, optimalisatie 12 pagina's, GEO-teksten", bedragen: "Eenmalig volgens offerte, factuur bij start", startdatum: "Start 1 december, oplevering half januari" }[k]!, true);
  await fill(rianne, jav.id, "primair_contact", "true");
  await fill(rianne, jav.id, "seo_zoekwoorden", "warmtepomp Assen, warmtepomp installateur Drenthe, hybride warmtepomp kosten");
  await fill(rianne, jav.id, "seo_doel", "Nulmeting, daarna top 5 in Drenthe op de drie hoofdzoekwoorden.");
  await fill(rianne, jav.id, "seo_ga4", "true");
  // seo_gsc ontbreekt bewust: daar wacht Glenn op.

  const seo = await svc(jav.id, "SEO/GEO");
  const ads = await svc(jav.id, "Google Ads");
  const handoff = await createWorkItem(rianne, {
    kind: "overdracht", title: "SEO/GEO-project JAV uitvoeren", clientId: jav.id, clientServiceId: seo.id, assigneeId: glenn.employeeId, dueDate: day(21),
    expectedResult: "Nulmeting en geoptimaliseerde dienstenpagina's, klaar voor interne controle.", allowIncomplete: true,
  });
  const h1 = await actOnWorkItem(glenn, { number: handoff.number, action: "info_vragen", expectedVersion: handoff.version, note: "Ik heb nog geen toegang tot Search Console. Kun je die bij de klant aanvragen?" });
  void h1;
  await createWorkItem(glenn, { kind: "taak", title: "Nulmeting posities en verkeer JAV", clientId: jav.id, clientServiceId: seo.id, assigneeId: glenn.employeeId, dueDate: day(0) });
  const meta = await createWorkItem(glenn, { kind: "taak", title: "Metadata dienstenpagina's herschrijven", clientId: jav.id, clientServiceId: seo.id, assigneeId: glenn.employeeId, dueDate: day(3) });
  await actOnWorkItem(glenn, { number: meta.number, action: "starten", expectedVersion: meta.version });
  await createWorkLog(glenn, { clientId: jav.id, description: "Technische crawl en indexatie gecontroleerd", minutes: 45, workItemId: null });
  await createWorkLog(dean, { clientId: jav.id, description: "Zoektermen november geanalyseerd, 14 uitsluitingen toegevoegd", minutes: 35 });
  const adsTask = await createWorkItem(rianne, { kind: "verzoek", title: "Maandrapportage Google Ads november", clientId: jav.id, clientServiceId: ads.id, assigneeId: dean.employeeId, dueDate: day(4), expectedResult: "Rapportage met kosten per lead, klaar om te versturen." });
  await actOnWorkItem(dean, { number: adsTask.number, action: "accepteren", expectedVersion: adsTask.version, expectedDoneOn: day(3) });
  await addAgreement(rianne, { clientId: jav.id, description: "Elke eerste maandag van de maand een korte update per mail.", agreedOn: day(-20), inScope: "ja", confirmed: true });
  await db.update(clients).set({ nextUpdateDue: day(5) }).where(eq(clients.id, jav.id));

  // A7 Carwash: gespreksverslag met opvolgingen
  await createCommunication(remke, {
    clientId: a7.id, kind: "meeting", subject: "Evaluatiegesprek november",
    body: "Actie 'wasbeurt + interieur' vanaf 1 december op de website. Openingstijden worden in de winter 08:00-18:00. Klant overweegt hoger Meta-budget in december. Wil nieuwe foto's van de nieuwe wasstraat. Volgende evaluatie over zes weken.",
    followUps: [
      { type: "werkitem", kind: "verzoek", title: "Decemberactie op homepage plaatsen", assigneeId: glenn.employeeId, dueDate: day(2) },
      { type: "werkitem", kind: "verzoek", title: "Winteropeningstijden aanpassen", assigneeId: glenn.employeeId, dueDate: day(1) },
      { type: "werkitem", kind: "verzoek", title: "Voorstel hoger Meta-budget december", assigneeId: dean.employeeId, dueDate: day(5) },
      { type: "afspraak", description: "Fotografie nieuwe wasstraat, scope en prijs nog bepalen", inScope: "nee" },
      { type: "werkitem", kind: "toezegging", title: "Evaluatiegesprek inplannen", assigneeId: remke.employeeId, dueDate: day(42) },
    ],
  });
  await createWorkItem(remke, { kind: "verzoek", title: "Contentplanning december A7", clientId: a7.id, assigneeId: julia.employeeId, dueDate: day(-1) });

  // Bakkerij De Korst: nieuw, nog niet startklaar
  await fill(rianne, korst.id, "activiteiten", "Ambachtelijke bakkerij met twee winkels in Assen.");
  await fill(rianne, korst.id, "offerte_akkoord", "Offerte 2026-121, akkoord 24 november", true);
  // Glenn vraagt Rianne om input
  await createWorkItem(glenn, { kind: "verzoek", title: "Referentiewebsites De Korst aanleveren", clientId: korst.id, assigneeId: rianne.employeeId, dueDate: day(1), expectedResult: "Drie websites die de klant mooi vindt, met waarom." });
  const ws = await svc(korst.id, "Websiteontwikkeling");
  void ws;
  console.log("Demodata klaar.");
}

main().catch((e) => { console.error(e); process.exitCode = 1; }).finally(() => pool.end());
