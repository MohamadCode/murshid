/** Creates tables and demo data in the configured database (Supabase or local). */
import "./_env";
import { q } from "../src/lib/db";

(async () => {
  const [r] = await q<{ n: number }>("select count(*)::int as n from users");
  console.log(`✅ Database ready (${process.env.DATABASE_URL ? "PostgreSQL" : "local PGlite"}) — ${r.n} users. Demo password: demo1234`);
  process.exit(0);
})().catch((e) => { console.error("❌", e.message); process.exit(1); });
