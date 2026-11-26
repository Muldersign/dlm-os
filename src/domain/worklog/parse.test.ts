import { describe, expect, it } from "vitest";
import { parseQuickLog } from "./parse";

describe("snelinvoer werklog", () => {
  it("herkent klant, omschrijving en minuten", () => {
    expect(parseQuickLog("JAV · metadata dienstenpagina's aangepast · 25m")).toEqual({
      clientToken: "JAV",
      description: "metadata dienstenpagina's aangepast",
      minutes: 25,
    });
  });
  it("herkent uren en streepjes", () => {
    expect(parseQuickLog("A7 - nieuwe actie op homepage - 1,5u")).toEqual({ clientToken: "A7", description: "nieuwe actie op homepage", minutes: 90 });
    expect(parseQuickLog("A7 · banner · 1u 15m").minutes).toBe(75);
  });
  it("zonder tijd en zonder klant", () => {
    expect(parseQuickLog("JAV · robots.txt gecontroleerd")).toEqual({ clientToken: "JAV", description: "robots.txt gecontroleerd", minutes: null });
    expect(parseQuickLog("alleen een omschrijving")).toEqual({ clientToken: null, description: "alleen een omschrijving", minutes: null });
  });
});
