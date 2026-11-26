import { expect, test } from "@playwright/test";
import { loginAs, unique } from "./helpers";

/**
 * TEST-PLAN scenario 3: één klantgesprek, meerdere opvolgingen, allemaal
 * gekoppeld aan het oorspronkelijke verslag.
 */
test("A7 Carwash: gesprek opsplitsen in opvolgingen", async ({ browser }) => {
  const remke = await loginAs(browser, "Remke");
  await remke.goto("/klanten?q=A7");
  await remke.getByRole("link", { name: "TEST · A7 Carwash" }).click();
  await remke.waitForURL(/\/klanten\/[0-9a-f-]{36}/);
  const clientId = remke.url().split("/").pop()!.split("?")[0];

  await remke.goto(`/vastleggen?soort=communicatie&klant=${clientId}`);
  await remke.getByLabel("Soort", { exact: true }).selectOption("meeting");
  const subject = unique("Evaluatiegesprek");
  await remke.getByLabel(/Onderwerp/).fill(subject);
  await remke.getByLabel("Bericht of samenvatting").fill(
    "Nieuwe actie op de website. Openingstijden gewijzigd. Mogelijk hoger advertentiebudget. Nieuwe fotografie. Volgende evaluatie over 6 weken.",
  );
  const followUps: [string, string, string?][] = [
    ["verzoek", "Nieuwe actie op website plaatsen", "Glenn Mulder"],
    ["verzoek", "Openingstijden aanpassen op website", "Glenn Mulder"],
    ["verzoek", "Voorstel hoger advertentiebudget", "Dean Vermaas"],
    ["toezegging", "Volgende evaluatie inplannen", "Remke Huisman (ik)"],
    ["afspraak", "Nieuwe fotografie, scope nog bepalen"],
  ];
  for (const [i, [kind, title, who]] of followUps.entries()) {
    await remke.getByRole("button", { name: "Opvolging", exact: true }).click();
    await remke.getByLabel("Soort opvolging").nth(i).selectOption(kind);
    await remke.getByLabel("Omschrijving").nth(i).fill(title);
    if (who) await remke.getByLabel("Verantwoordelijke").nth(followUps.slice(0, i).filter((f) => f[2]).length).selectOption({ label: who });
  }
  await remke.getByRole("button", { name: /Vastleggen met 5 opvolgingen/ }).click();
  await expect(remke.getByText(subject)).toBeVisible();
  await expect(remke.locator("li", { hasText: subject }).getByText("5 opvolging(en)")).toBeVisible();

  // Glenn ziet twee nieuwe verzoeken, met verwijzing naar het bericht
  const glenn = await loginAs(browser, "Glenn");
  await expect(glenn.locator("#wacht-op-mij")).toContainText("Openingstijden aanpassen op website");
  await glenn.locator("#wacht-op-mij").getByRole("link", { name: "Openingstijden aanpassen op website" }).first().click();
  await glenn.getByRole("link", { name: "Oorspronkelijk bericht" }).click();
  await expect(glenn.getByText(subject)).toBeVisible();

  // Afspraak staat bij afspraken met bron
  await remke.goto(`/klanten/${clientId}?tab=afspraken`);
  await expect(remke.getByText("Nieuwe fotografie, scope nog bepalen").first()).toBeVisible();
});

test("rechten: medewerker kan geen projectmanager wisselen", async ({ browser }) => {
  const dean = await loginAs(browser, "Dean");
  await dean.goto("/klanten?q=KORST");
  await dean.getByRole("link", { name: "TEST · Bakkerij De Korst" }).click();
  await dean.waitForURL(/\/klanten\/[0-9a-f-]{36}/);
  // Dean zit niet in het klantteam: geen knoppen om team of gegevens te wijzigen.
  await expect(dean.getByRole("button", { name: "Teamlid" })).toHaveCount(0);
  await dean.goto(dean.url().split("?")[0] + "?tab=klantkaart");
  await expect(dean.getByRole("button", { name: "Bedrijfsnaam" })).toBeDisabled();
});
