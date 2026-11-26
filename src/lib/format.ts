/** Nederlandse weergave, tijdzone Europe/Amsterdam. */
const TZ = "Europe/Amsterdam";
const MONTHS = ["jan", "feb", "mrt", "apr", "mei", "jun", "jul", "aug", "sep", "okt", "nov", "dec"];
const DAYS = ["zo", "ma", "di", "wo", "do", "vr", "za"];

export function todayIso(now = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(now);
}

function parse(iso: string) {
  return new Date(iso.slice(0, 10) + "T12:00:00Z");
}

function diffDays(a: string, b: string) {
  return Math.round((+parse(b) - +parse(a)) / 864e5);
}

/** "vandaag", "morgen", "do 3 dec", "3 dec 2025" */
export function formatDate(iso: string | null | undefined, today = todayIso()) {
  if (!iso) return "";
  const d = parse(iso);
  const n = diffDays(today, iso);
  if (n === 0) return "vandaag";
  if (n === 1) return "morgen";
  if (n === -1) return "gisteren";
  const base = `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`;
  if (n > 1 && n < 7) return `${DAYS[d.getUTCDay()]} ${base}`;
  return d.getUTCFullYear() === parse(today).getUTCFullYear() ? base : `${base} ${d.getUTCFullYear()}`;
}

export type DueTone = "danger" | "warning" | "neutral";
export function dueInfo(iso: string, today = todayIso()): { label: string; tone: DueTone } {
  const n = diffDays(today, iso);
  if (n < 0) return { label: n === -1 ? "1 dag te laat" : `${-n} dagen te laat`, tone: "danger" };
  if (n === 0) return { label: "vandaag", tone: "warning" };
  return { label: formatDate(iso, today), tone: "neutral" };
}

export function formatDateTime(d: Date | string) {
  const date = typeof d === "string" ? new Date(d) : d;
  return new Intl.DateTimeFormat("nl-NL", { timeZone: TZ, day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(date);
}

export function formatMinutes(m: number | null | undefined) {
  if (!m) return "";
  const h = Math.floor(m / 60);
  const r = m % 60;
  return h ? (r ? `${h}u ${r}m` : `${h}u`) : `${r}m`;
}

export function addDaysIso(iso: string, days: number) {
  const d = parse(iso);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}
