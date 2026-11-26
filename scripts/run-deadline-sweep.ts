/**
 * Herinneringen en escalaties (DEC-007). Draai elk werkdag om 08:00 via cron
 * of later via de achtergrondtaken-worker. Idempotent: dubbel draaien geeft geen dubbele meldingen.
 */
import { pool } from "../src/server/db";
import { runDeadlineSweep } from "../src/server/services/work-items";

runDeadlineSweep()
  .then((r) => console.log(`Herinneringen: ${r.reminders}, escalaties: ${r.escalations}`))
  .finally(() => pool.end());
