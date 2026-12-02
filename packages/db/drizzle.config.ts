import { defineConfig } from "drizzle-kit";
import { dbEnv } from "./src/env.js";

export default defineConfig({
  schema: "./src/schema/index.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: {
    url: dbEnv.DATABASE_URL,
  },
  verbose: true,
  strict: true,
});
