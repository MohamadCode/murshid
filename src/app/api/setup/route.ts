// One-off setup / status endpoint for a fresh deployment.
//   GET /api/setup?key=SETUP_KEY          -> creates tables + demo data if missing, returns row counts
//   GET /api/setup?key=SETUP_KEY&reset=1  -> wipes everything and re-seeds (demo only!)
import { q, getDb } from "@/lib/db";
import { json } from "@/lib/api";
import { aiEnabled, MODEL } from "@/lib/claude";

export const maxDuration = 300;

export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams;
  const key = process.env.SETUP_KEY;
  if (!key || sp.get("key") !== key) return json({ error: "unauthorized" }, 401);
  try {
    if (sp.get("reset") === "1") {
      await (await getDb()).exec("drop schema public cascade; create schema public;");
      (globalThis as any).__murshidDb = undefined;
    }
    await getDb();
    const [c] = await q<any>(`select (select count(*)::int from users) as users,
        (select count(*)::int from students) as students,
        (select count(*)::int from courses) as courses,
        (select count(*)::int from sections) as sections,
        (select count(*)::int from books) as books,
        (select count(*)::int from material_pages) as material_pages`);
    return json({ ok: true, database: process.env.DATABASE_URL ? "postgres" : "pglite", counts: c, claude: aiEnabled() ? "configured" : "missing ANTHROPIC_API_KEY", model: MODEL, demo_password: "demo1234" });
  } catch (e) {
    return json({ ok: false, error: (e as Error).message }, 500);
  }
}
