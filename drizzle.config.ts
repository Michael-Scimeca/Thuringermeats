import { defineConfig } from "drizzle-kit";

// `npm run db:generate` writes a new migration to /drizzle after the schema changes.
// The site applies migrations itself when it first opens the database.
export default defineConfig({
  dialect: "postgresql",
  schema: "./lib/server/db/schema.ts",
  out: "./drizzle",
});
