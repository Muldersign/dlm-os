/**
 * Eenvoudige planner voor achtergrondtaken (draait als eigen container).
 * Elke werkdag om 08:00 Europe/Amsterdam: herinneringen en escalaties.
 * De taak is idempotent, dus een herstart of dubbele run geeft geen dubbele meldingen.
 */
import { runDeadlineSweep } from "../src/server/services/work-items";

const HOUR = Number(process.env.SWEEP_HOUR ?? 8);
let lastRun = "";

function amsterdam(now = new Date()) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Amsterdam", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", weekday: "short", hourCycle: "h23" })
      .formatToParts(now)
      .map((p) => [p.type, p.value]),
  );
  return { date: `${parts.year}-${parts.month}-${parts.day}`, hour: Number(parts.hour), weekday: parts.weekday };
}

async function tick() {
  const t = amsterdam();
  if (t.hour >= HOUR && lastRun !== t.date && !["Sat", "Sun"].includes(t.weekday)) {
    lastRun = t.date;
    try {
      const r = await runDeadlineSweep();
      console.log(`${new Date().toISOString()} herinneringen=${r.reminders} escalaties=${r.escalations}`);
    } catch (e) {
      lastRun = "";
      console.error("Fout bij herinneringen", e);
    }
  }
}

console.log(`Planner gestart, dagelijks om ${HOUR}:00 (Europe/Amsterdam).`);
void tick();
setInterval(tick, 5 * 60 * 1000);
