/**
 * Pure businessregels voor werkitems. Geen database, geen UI.
 * Zie docs/WORKFLOWS.md §2 voor de statusflow.
 */

export type WorkItemKind = "taak" | "verzoek" | "overdracht" | "toezegging" | "klantverzoek";
export type WorkItemStatus =
  | "concept"
  | "niet_ingepland"
  | "ingepland"
  | "in_uitvoering"
  | "wacht_op_collega"
  | "wacht_op_klant"
  | "interne_controle"
  | "wacht_op_akkoord"
  | "correcties_vereist"
  | "geblokkeerd"
  | "afgerond"
  | "geannuleerd";
export type ResponseStatus = "nieuw" | "geaccepteerd" | "info_gevraagd" | "deadline_voorgesteld" | "afgewezen";

export type WorkItemState = {
  kind: WorkItemKind;
  status: WorkItemStatus;
  responseStatus: ResponseStatus | null;
  requesterId: string;
  assigneeId: string;
  blockedResolverId?: string | null;
};

export const CLOSED: WorkItemStatus[] = ["afgerond", "geannuleerd"];
export const isClosed = (s: WorkItemStatus) => CLOSED.includes(s);

/** Soorten waarbij de ontvanger eerst moet reageren (accepteren, info vragen, ...). */
export const needsResponse = (kind: WorkItemKind) => kind === "verzoek" || kind === "overdracht";

export type Turn =
  | { who: "medewerker"; employeeId: string; reason: string }
  | { who: "klant"; reason: string }
  | { who: "niemand"; reason: string };

/**
 * Wie is aan zet? Wordt altijd berekend, nooit opgeslagen.
 */
export function whoseTurn(w: WorkItemState): Turn {
  if (w.status === "afgerond") return { who: "niemand", reason: "Afgerond" };
  if (w.status === "geannuleerd") return { who: "niemand", reason: "Geannuleerd" };

  if (needsResponse(w.kind)) {
    switch (w.responseStatus) {
      case "nieuw":
        return { who: "medewerker", employeeId: w.assigneeId, reason: "Moet reageren" };
      case "info_gevraagd":
        return { who: "medewerker", employeeId: w.requesterId, reason: "Info gevraagd" };
      case "deadline_voorgesteld":
        return { who: "medewerker", employeeId: w.requesterId, reason: "Andere deadline voorgesteld" };
      case "afgewezen":
        return { who: "medewerker", employeeId: w.requesterId, reason: "Afgewezen" };
      default:
        break;
    }
  }

  switch (w.status) {
    case "wacht_op_klant":
    case "wacht_op_akkoord":
      return { who: "klant", reason: w.status === "wacht_op_akkoord" ? "Wacht op akkoord klant" : "Wacht op klant" };
    case "interne_controle":
      return { who: "medewerker", employeeId: w.requesterId, reason: "Interne controle" };
    case "geblokkeerd":
      return {
        who: "medewerker",
        employeeId: w.blockedResolverId ?? w.assigneeId,
        reason: "Blokkade oplossen",
      };
    case "correcties_vereist":
      return { who: "medewerker", employeeId: w.assigneeId, reason: "Correcties verwerken" };
    default:
      return { who: "medewerker", employeeId: w.assigneeId, reason: "Uitvoeren" };
  }
}

/* ───────────── Acties ───────────── */

export type Action =
  | "accepteren"
  | "info_vragen"
  | "info_geleverd"
  | "deadline_voorstellen"
  | "deadline_akkoord"
  | "deadline_afwijzen"
  | "afwijzen"
  | "starten"
  | "opleveren"
  | "goedkeuren"
  | "correcties_vragen"
  | "blokkeren"
  | "deblokkeren"
  | "wacht_op_klant"
  | "afronden"
  | "annuleren"
  | "heropenen";

export type Actor = { employeeId: string; isManagement: boolean };

export const ACTION_LABELS: Record<Action, string> = {
  accepteren: "Accepteren",
  info_vragen: "Info vragen",
  info_geleverd: "Info aangeleverd",
  deadline_voorstellen: "Andere deadline voorstellen",
  deadline_akkoord: "Nieuwe deadline akkoord",
  deadline_afwijzen: "Oude deadline houden",
  afwijzen: "Afwijzen",
  starten: "Starten",
  opleveren: "Opleveren ter controle",
  goedkeuren: "Goedkeuren",
  correcties_vragen: "Correcties vragen",
  blokkeren: "Blokkade melden",
  deblokkeren: "Blokkade opgelost",
  wacht_op_klant: "Wacht op klant",
  afronden: "Afronden",
  annuleren: "Annuleren",
  heropenen: "Heropenen",
};

/** Welke acties mag deze persoon nu uitvoeren? Volgorde = volgorde van knoppen. */
export function availableActions(w: WorkItemState, actor: Actor): Action[] {
  const isAssignee = actor.employeeId === w.assigneeId;
  const isRequester = actor.employeeId === w.requesterId;
  const isResolver = actor.employeeId === w.blockedResolverId;
  const out: Action[] = [];

  if (isClosed(w.status)) {
    if (isRequester || isAssignee || actor.isManagement) out.push("heropenen");
    return out;
  }

  if (needsResponse(w.kind) && w.responseStatus !== "geaccepteerd") {
    if (w.responseStatus === "nieuw" && isAssignee) out.push("accepteren", "info_vragen", "deadline_voorstellen", "afwijzen");
    if (w.responseStatus === "info_gevraagd" && isRequester) out.push("info_geleverd");
    if (w.responseStatus === "deadline_voorgesteld" && isRequester) out.push("deadline_akkoord", "deadline_afwijzen");
    if (w.responseStatus === "afgewezen" && isRequester) out.push("heropenen");
    if (isRequester || actor.isManagement) out.push("annuleren");
    return dedupe(out);
  }

  // Uitvoering
  if (isAssignee) {
    if (["concept", "niet_ingepland", "ingepland", "wacht_op_collega", "wacht_op_klant", "correcties_vereist"].includes(w.status))
      out.push("starten");
    if (["in_uitvoering", "correcties_vereist"].includes(w.status)) {
      // Taak die je zelf aanmaakte: direct afronden. Anders: opleveren ter controle.
      out.push(isRequester ? "afronden" : "opleveren");
    }
    if (w.status !== "geblokkeerd" && w.status !== "interne_controle") out.push("blokkeren", "wacht_op_klant");
  }
  if (w.status === "geblokkeerd" && (isAssignee || isResolver || isRequester)) out.push("deblokkeren");
  if (w.status === "wacht_op_klant" && isAssignee) out.push("deblokkeren");
  if (w.status === "interne_controle" && isRequester) out.push("goedkeuren", "correcties_vragen");
  if (isRequester || actor.isManagement) out.push("annuleren");
  if (isAssignee && isRequester && !out.includes("afronden")) out.push("afronden");
  return dedupe(out);
}

const dedupe = <T,>(a: T[]) => [...new Set(a)];

export type Transition = {
  status?: WorkItemStatus;
  responseStatus?: ResponseStatus | null;
  /** Ontvanger van de melding, als die er is. */
  notify?: "requester" | "assignee" | "resolver";
  requiresAction?: boolean;
};

/** Gevolg van een actie. Gooit een fout als de actie niet mag. */
export function applyAction(w: WorkItemState, action: Action, actor: Actor): Transition {
  if (!availableActions(w, actor).includes(action)) {
    throw new DomainError(`Actie "${ACTION_LABELS[action]}" is nu niet mogelijk.`);
  }
  switch (action) {
    case "accepteren":
      return { responseStatus: "geaccepteerd", status: "ingepland", notify: "requester" };
    case "info_vragen":
      return { responseStatus: "info_gevraagd", status: "wacht_op_collega", notify: "requester", requiresAction: true };
    case "info_geleverd":
      return { responseStatus: "nieuw", status: "niet_ingepland", notify: "assignee", requiresAction: true };
    case "deadline_voorstellen":
      return { responseStatus: "deadline_voorgesteld", notify: "requester", requiresAction: true };
    case "deadline_akkoord":
      return { responseStatus: "geaccepteerd", status: "ingepland", notify: "assignee" };
    case "deadline_afwijzen":
      return { responseStatus: "nieuw", notify: "assignee", requiresAction: true };
    case "afwijzen":
      return { responseStatus: "afgewezen", notify: "requester", requiresAction: true };
    case "starten":
      return { status: "in_uitvoering" };
    case "opleveren":
      return { status: "interne_controle", notify: "requester", requiresAction: true };
    case "goedkeuren":
    case "afronden":
      return { status: "afgerond", notify: actor.employeeId === w.requesterId ? "assignee" : "requester" };
    case "correcties_vragen":
      return { status: "correcties_vereist", notify: "assignee", requiresAction: true };
    case "blokkeren":
      return { status: "geblokkeerd", notify: "resolver", requiresAction: true };
    case "deblokkeren":
      return { status: "in_uitvoering", notify: "assignee" };
    case "wacht_op_klant":
      return { status: "wacht_op_klant" };
    case "annuleren":
      return { status: "geannuleerd", notify: actor.employeeId === w.requesterId ? "assignee" : "requester" };
    case "heropenen":
      return {
        status: "niet_ingepland",
        responseStatus: needsResponse(w.kind) ? "nieuw" : null,
        notify: actor.employeeId === w.assigneeId ? "requester" : "assignee",
        requiresAction: true,
      };
  }
}

export class DomainError extends Error {}

/* ───────────── Overzichten ───────────── */

export type Perspective = "wacht_op_mij" | "ik_wacht_op" | "wacht_op_klant" | "mijn_werk";

/** In welk overzicht valt dit item voor deze medewerker? Eén record, meerdere perspectieven. */
export function perspectivesFor(w: WorkItemState, me: string): Perspective[] {
  if (isClosed(w.status)) return [];
  const turn = whoseTurn(w);
  const out: Perspective[] = [];
  if (turn.who === "klant") {
    if (w.assigneeId === me || w.requesterId === me) out.push("wacht_op_klant");
    return out;
  }
  if (turn.who !== "medewerker") return out;
  const iAmOnTurn = turn.employeeId === me;
  const otherPartyIsMe = (w.requesterId === me || w.assigneeId === me) && !iAmOnTurn;
  const fromSomeoneElse = w.requesterId !== w.assigneeId;
  if (iAmOnTurn && fromSomeoneElse) out.push("wacht_op_mij");
  if (iAmOnTurn && !fromSomeoneElse) out.push("mijn_werk");
  if (otherPartyIsMe) out.push("ik_wacht_op");
  return out;
}

/* ───────────── Deadlines ───────────── */

/** Telt werkdagen (ma t/m vr) tussen twee ISO-datums. Positief = b ligt na a. */
export function workdaysBetween(a: string, b: string): number {
  const start = new Date(a + "T12:00:00Z");
  const end = new Date(b + "T12:00:00Z");
  const sign = end >= start ? 1 : -1;
  let [from, to] = sign === 1 ? [start, end] : [end, start];
  let n = 0;
  const d = new Date(from);
  while (d < to) {
    d.setUTCDate(d.getUTCDate() + 1);
    const day = d.getUTCDay();
    if (day !== 0 && day !== 6) n++;
  }
  [from, to] = [start, end];
  return n * sign;
}

/** Overschreden met minstens `days` werkdagen? Gebruikt voor escalatie (DEC-007). */
export function isOverdueBy(dueDate: string, today: string, days: number): boolean {
  return workdaysBetween(dueDate, today) >= days;
}

export function addWorkdays(iso: string, days: number): string {
  const d = new Date(iso + "T12:00:00Z");
  let left = days;
  while (left > 0) {
    d.setUTCDate(d.getUTCDate() + 1);
    const day = d.getUTCDay();
    if (day !== 0 && day !== 6) left--;
  }
  return d.toISOString().slice(0, 10);
}

/** Gewogen voortgang: som gewichten afgerond / som gewichten niet geannuleerd. */
export function progress(items: { status: WorkItemStatus; weight: number }[]): number | null {
  const relevant = items.filter((i) => i.status !== "geannuleerd");
  const total = relevant.reduce((s, i) => s + i.weight, 0);
  if (total === 0) return null;
  const done = relevant.filter((i) => i.status === "afgerond").reduce((s, i) => s + i.weight, 0);
  return Math.round((done / total) * 100);
}
