import { describe, expect, it } from "vitest";
import {
  addWorkdays,
  applyAction,
  availableActions,
  DomainError,
  isOverdueBy,
  perspectivesFor,
  progress,
  whoseTurn,
  workdaysBetween,
  type WorkItemState,
} from "./rules";

const RIANNE = "rianne";
const GLENN = "glenn";
const rianne = { employeeId: RIANNE, isManagement: false };
const glenn = { employeeId: GLENN, isManagement: false };

const handoff = (over: Partial<WorkItemState> = {}): WorkItemState => ({
  kind: "overdracht",
  status: "niet_ingepland",
  responseStatus: "nieuw",
  requesterId: RIANNE,
  assigneeId: GLENN,
  ...over,
});

describe("wie is aan zet", () => {
  it("nieuwe overdracht: ontvanger moet reageren", () => {
    expect(whoseTurn(handoff())).toMatchObject({ who: "medewerker", employeeId: GLENN });
  });
  it("info gevraagd: aanvrager is aan zet", () => {
    expect(whoseTurn(handoff({ responseStatus: "info_gevraagd" }))).toMatchObject({ employeeId: RIANNE });
  });
  it("interne controle: aanvrager is aan zet", () => {
    expect(whoseTurn(handoff({ responseStatus: "geaccepteerd", status: "interne_controle" }))).toMatchObject({
      employeeId: RIANNE,
    });
  });
  it("wacht op klant: klant is aan zet", () => {
    expect(whoseTurn(handoff({ responseStatus: "geaccepteerd", status: "wacht_op_klant" })).who).toBe("klant");
  });
  it("geblokkeerd: oplosser is aan zet", () => {
    expect(
      whoseTurn(handoff({ responseStatus: "geaccepteerd", status: "geblokkeerd", blockedResolverId: "dean" })),
    ).toMatchObject({ employeeId: "dean" });
  });
});

describe("één registratie, meerdere perspectieven", () => {
  it("nieuw verzoek staat bij Glenn onder wacht op mij en bij Rianne onder ik wacht op", () => {
    const w = handoff();
    expect(perspectivesFor(w, GLENN)).toEqual(["wacht_op_mij"]);
    expect(perspectivesFor(w, RIANNE)).toEqual(["ik_wacht_op"]);
    expect(perspectivesFor(w, "dean")).toEqual([]);
  });
  it("eigen taak valt onder mijn werk", () => {
    const w: WorkItemState = { kind: "taak", status: "ingepland", responseStatus: null, requesterId: GLENN, assigneeId: GLENN };
    expect(perspectivesFor(w, GLENN)).toEqual(["mijn_werk"]);
  });
  it("afgerond item verschijnt nergens", () => {
    expect(perspectivesFor(handoff({ status: "afgerond", responseStatus: "geaccepteerd" }), RIANNE)).toEqual([]);
  });
});

describe("statusflow overdracht (TEST-PLAN scenario 1)", () => {
  it("doorloopt accepteren, info vragen, opleveren, correcties, goedkeuren", () => {
    let w = handoff();
    expect(availableActions(w, glenn)).toEqual(["accepteren", "info_vragen", "deadline_voorstellen", "afwijzen"]);
    expect(availableActions(w, rianne)).toEqual(["annuleren"]);

    w = { ...w, ...applyAction(w, "info_vragen", glenn) };
    expect(w.responseStatus).toBe("info_gevraagd");
    expect(availableActions(w, glenn)).toEqual([]);

    w = { ...w, ...applyAction(w, "info_geleverd", rianne) };
    expect(w.responseStatus).toBe("nieuw");

    w = { ...w, ...applyAction(w, "accepteren", glenn) };
    expect(w).toMatchObject({ responseStatus: "geaccepteerd", status: "ingepland" });

    w = { ...w, ...applyAction(w, "starten", glenn) };
    w = { ...w, ...applyAction(w, "opleveren", glenn) };
    expect(w.status).toBe("interne_controle");
    expect(availableActions(w, glenn)).not.toContain("goedkeuren");

    w = { ...w, ...applyAction(w, "correcties_vragen", rianne) };
    expect(w.status).toBe("correcties_vereist");
    w = { ...w, ...applyAction(w, "opleveren", glenn) };
    w = { ...w, ...applyAction(w, "goedkeuren", rianne) };
    expect(w.status).toBe("afgerond");
  });

  it("weigert een actie van de verkeerde persoon", () => {
    expect(() => applyAction(handoff(), "accepteren", rianne)).toThrow(DomainError);
  });

  it("andere deadline: aanvrager beslist", () => {
    let w = handoff();
    w = { ...w, ...applyAction(w, "deadline_voorstellen", glenn) };
    expect(availableActions(w, rianne)).toContain("deadline_akkoord");
    w = { ...w, ...applyAction(w, "deadline_akkoord", rianne) };
    expect(w.responseStatus).toBe("geaccepteerd");
  });
});

describe("werkdagen", () => {
  it("telt weekenden niet mee", () => {
    // vr 27 nov 2026 -> ma 30 nov 2026 = 1 werkdag
    expect(workdaysBetween("2026-11-27", "2026-11-30")).toBe(1);
    expect(workdaysBetween("2026-11-30", "2026-11-27")).toBe(-1);
  });
  it("escalatie na 1 werkdag te laat", () => {
    expect(isOverdueBy("2026-11-27", "2026-11-28", 1)).toBe(false); // zaterdag
    expect(isOverdueBy("2026-11-27", "2026-11-30", 1)).toBe(true);
  });
  it("telt werkdagen op", () => {
    expect(addWorkdays("2026-11-27", 1)).toBe("2026-11-30");
  });
});

describe("voortgang", () => {
  it("weegt en negeert geannuleerd", () => {
    expect(
      progress([
        { status: "afgerond", weight: 3 },
        { status: "in_uitvoering", weight: 1 },
        { status: "geannuleerd", weight: 5 },
      ]),
    ).toBe(75);
    expect(progress([])).toBeNull();
  });
});
