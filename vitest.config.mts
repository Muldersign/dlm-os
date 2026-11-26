import { defineConfig } from "vitest/config";
import path from "node:path";

export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "src"),
      "server-only": path.resolve(import.meta.dirname, "test/server-only-stub.ts"),
    },
  },
  test: {
    include: ["src/**/*.test.ts"],
    fileParallelism: false,
    env: {
      // Integratietests draaien altijd tegen een aparte testdatabase.
      DATABASE_URL: process.env.TEST_DATABASE_URL ?? "postgres://dlm:dlm_dev@localhost:5432/dlm_os_test",
    },
  },
});
