import { defineConfig, devices } from "@playwright/test";

/**
 * End-to-end tests (TEST-PLAN.md). Verwacht een draaiende app op E2E_BASE_URL
 * met testdata (pnpm db:seed) en REQUIRE_2FA=false in die omgeving.
 */
export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  workers: 1,
  reporter: [["list"]],
  use: {
    baseURL: process.env.E2E_BASE_URL ?? "http://localhost:3000",
    locale: "nl-NL",
    timezoneId: "Europe/Amsterdam",
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "mobiel", use: { ...devices["Pixel 7"] }, testMatch: /mobiel\.spec\.ts/ },
  ],
});
