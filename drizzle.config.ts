import { defineConfig } from "drizzle-kit";

// drizzle-kit does not read .env.local on its own
try {
  process.loadEnvFile(".env.local");
} catch {
  // fall back to the real environment (e.g. in production)
}

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/lib/db/schema.ts",
  out: "./drizzle",
  dbCredentials: { url: process.env.DATABASE_URL! },
});
