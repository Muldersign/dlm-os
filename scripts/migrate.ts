/** Voert de SQL-migraties uit (drizzle/). Gebruikt in productie vóór de app start. */
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { db, pool } from "../src/server/db";

migrate(db, { migrationsFolder: "drizzle" })
  .then(() => console.log("Migraties uitgevoerd."))
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
