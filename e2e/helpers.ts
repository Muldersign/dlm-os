import { expect, type Browser, type Page } from "@playwright/test";

export const PASSWORD = process.env.SEED_PASSWORD ?? "dlm-ontwikkel-2026";

export async function loginAs(browser: Browser, firstName: string): Promise<Page> {
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  await page.goto("/login");
  await page.getByLabel("E-mailadres").fill(`${firstName.toLowerCase()}@dlm-os.test`);
  await page.getByLabel("Wachtwoord").fill(PASSWORD);
  await page.getByRole("button", { name: "Inloggen" }).click();
  await expect(page.getByRole("heading", { name: "Mijn werkplek" })).toBeVisible();
  return page;
}

export const unique = (s: string) => `${s} ${Date.now().toString(36)}`;
