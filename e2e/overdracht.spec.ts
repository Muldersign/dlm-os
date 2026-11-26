import { expect, test } from "@playwright/test";
import { loginAs, unique } from "./helpers";

/**
 * TEST-PLAN scenario 1: overdracht van projectmanager naar specialist.
 * Rianne maakt een klant aan, vult startklaar in, draagt over aan Glenn.
 * Glenn vraagt info, Rianne levert, Glenn accepteert, werkt, legt tijd vast,
 * levert op; Rianne vraagt correcties en keurt goed.
 */
test("overdracht Rianne naar Glenn, van begin tot eind", async ({ browser }) => {
  test.setTimeout(120_000);
  const rianne = await loginAs(browser, "Rianne");
  const glenn = await loginAs(browser, "Glenn");
  const clientName = unique("TEST · E2E Bakkerij");
  const code = `E2E${Date.now().toString(36).slice(-5).toUpperCase()}`;

  // 1. Klant aanmaken
  await rianne.goto("/klanten/nieuw");
  await rianne.getByLabel("Bedrijfsnaam").fill(clientName);
  await rianne.getByLabel("Afkorting").fill(code);
  await rianne.getByRole("button", { name: "Klant aanmaken" }).click();
  await expect(rianne.getByRole("heading", { name: clientName })).toBeVisible();
  const clientUrl = rianne.url();

  // 2. Klantkaart: veld invullen, historie zichtbaar na refresh
  await rianne.goto(`${clientUrl}?tab=klantkaart`);
  const activiteiten = rianne.locator("div.grid", { hasText: "Wat doet het bedrijf" }).getByRole("button").first();
  await activiteiten.click();
  await rianne.locator("textarea").first().fill("Ambachtelijke bakkerij in Assen");
  await rianne.getByRole("button", { name: "Opslaan" }).click();
  const saved = rianne.getByRole("button", { name: "Wat doet het bedrijf" });
  await expect(saved).toHaveText("Ambachtelijke bakkerij in Assen");
  await expect(rianne.locator("p[role=alert]")).toHaveCount(0);
  await rianne.reload();
  await expect(saved).toHaveText("Ambachtelijke bakkerij in Assen");

  // 3. Dienst toevoegen met Glenn als specialist
  await rianne.goto(clientUrl);
  await rianne.getByRole("button", { name: "Dienst" }).click();
  await rianne.getByLabel("Dienst", { exact: true }).selectOption({ label: "Websiteontwikkeling" });
  await rianne.getByLabel("Specialist").selectOption({ label: "Glenn Mulder" });
  await rianne.getByRole("button", { name: "Dienst toevoegen" }).click();
  await expect(rianne.getByRole("cell", { name: "Websiteontwikkeling" })).toBeVisible();

  // 4. Overdracht zonder startklaar wordt geweigerd
  await rianne.goto(`${clientUrl}?tab=startklaar`);
  await expect(rianne.getByText(/verplicht ingevuld/)).toBeVisible();
  await rianne.goto(`/vastleggen?soort=werkitem&klant=${clientUrl.split("/").pop()}`);
  await rianne.getByText("Overdracht", { exact: true }).click();
  const title = unique("Website bouwen");
  await rianne.getByLabel("Wat moet er gebeuren?").fill(title);
  await rianne.getByLabel("Dienst").selectOption({ label: "Websiteontwikkeling" });
  await rianne.getByLabel("Wie is verantwoordelijk?").selectOption({ label: "Glenn Mulder · Webdesigner" });
  await rianne.getByRole("button", { name: "Overdragen" }).click();
  await expect(rianne.locator("p[role=alert]")).toContainText("Nog niet startklaar");

  // 5. Toch overdragen met open punten (expliciete keuze)
  await rianne.getByText("Toch overdragen").click();
  await rianne.getByRole("button", { name: "Overdragen" }).click();
  await expect(rianne.getByRole("heading", { name: title })).toBeVisible();
  await expect(rianne.getByTestId("aan-zet")).toContainText("Glenn Mulder");
  const itemUrl = new URL(rianne.url()).pathname;

  // Eén registratie, twee perspectieven
  await rianne.goto("/werk?lijst=ik_wacht_op");
  await expect(rianne.getByRole("link", { name: title })).toBeVisible();
  await glenn.goto("/");
  await expect(glenn.locator("#wacht-op-mij")).toContainText(title);

  // 6. Glenn vraagt info
  await glenn.goto(itemUrl);
  await glenn.getByRole("button", { name: "Info vragen" }).click();
  await glenn.getByLabel("Welke informatie heb je nodig?").fill("Hostinggegevens en logo graag");
  await glenn.getByRole("button", { name: "Info vragen" }).last().click();
  await expect(glenn.getByTestId("aan-zet")).toContainText("Rianne");

  // 7. Rianne ziet melding, levert info aan
  await rianne.goto("/inbox");
  await expect(rianne.getByRole("link", { name: new RegExp(`vraagt info · ${title}`) })).toBeVisible();
  await rianne.goto(itemUrl);
  await rianne.getByRole("button", { name: "Info aangeleverd" }).click();
  await expect(rianne.getByTestId("aan-zet")).toContainText("Glenn");

  // 8. Glenn accepteert met verwachte opleverdatum
  await glenn.goto(itemUrl);
  await glenn.getByRole("button", { name: "Accepteren" }).click();
  await glenn.getByRole("button", { name: "Accepteren" }).last().click();
  await expect(glenn.getByText("Geaccepteerd").or(glenn.getByText("Ingepland")).first()).toBeVisible();
  await rianne.goto(itemUrl);
  await expect(rianne.getByText(/accepteerde/)).toBeVisible();

  // 9-10. Glenn start, levert op met bewijs en 90 minuten
  await glenn.goto(itemUrl);
  await glenn.getByRole("button", { name: "Starten" }).click();
  await expect(glenn.getByText("In uitvoering").first()).toBeVisible();
  await glenn.getByRole("button", { name: "Opleveren ter controle" }).click();
  await glenn.getByLabel(/Opleverbewijs/).fill("https://preview.voorbeeld.test/bakkerij");
  await glenn.getByLabel(/Tijd besteed/).fill("90");
  await glenn.getByRole("button", { name: "Opleveren ter controle" }).last().click();
  await expect(glenn.getByText("Interne controle").first()).toBeVisible();

  // 11. Werklog op klant zichtbaar, één regel met tijd
  await rianne.goto(`${clientUrl}?tab=werklog`);
  await expect(rianne.getByRole("cell", { name: "1u 30m" }).first()).toBeVisible();

  // 12. Rianne vraagt correcties, Glenn levert opnieuw op, Rianne keurt goed
  await rianne.goto(itemUrl);
  await rianne.getByRole("button", { name: "Correcties vragen" }).click();
  await rianne.getByLabel("Wat moet er anders?").fill("Openingstijden in de footer");
  await rianne.getByRole("button", { name: "Correcties vragen" }).last().click();
  await expect(rianne.getByText("Correcties vereist").first()).toBeVisible();
  await glenn.goto(itemUrl);
  await glenn.getByRole("button", { name: "Opleveren ter controle" }).click();
  await glenn.getByLabel(/Opleverbewijs/).fill("https://preview.voorbeeld.test/bakkerij-v2");
  await glenn.getByRole("button", { name: "Opleveren ter controle" }).last().click();
  await expect(glenn.getByText("Interne controle").first()).toBeVisible();
  await rianne.goto(itemUrl);
  await rianne.getByRole("button", { name: "Goedkeuren" }).click();
  await rianne.getByRole("button", { name: "Goedkeuren" }).last().click();
  await expect(rianne.getByText("Afgerond").first()).toBeVisible();

  // 15. Historie
  for (const t of ["maakte dit aan", "vroeg om informatie", "accepteerde", "leverde op ter controle", "vroeg om correcties", "keurde goed"])
    await expect(rianne.getByText(t).first()).toBeVisible();
  await rianne.goto(`${clientUrl}?tab=historie`);
  await expect(rianne.getByText("Wat doet het bedrijf gewijzigd").or(rianne.getByText("Wat doet het bedrijf")).first()).toBeVisible();
});

test("niet ingelogd: beveiligde pagina's en acties zijn dicht", async ({ request, page }) => {
  for (const path of ["/", "/klanten", "/werk/1", "/inbox"]) {
    const res = await request.get(path, { maxRedirects: 0 });
    expect(res.status(), path).toBe(307);
    expect(res.headers()["location"]).toContain("/login");
  }
  await page.goto("/klanten");
  await expect(page).toHaveURL(/\/login/);
});
