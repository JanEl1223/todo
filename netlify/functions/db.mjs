import { neon } from "@neondatabase/serverless";

export function getDb() {
  const dbUrl = Netlify.env.get("DATABASE_URL");
  if (!dbUrl) {
    throw new Error("DATABASE_URL environment variable is not set");
  }
  return neon(dbUrl);
}
