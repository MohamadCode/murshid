import { json } from "@/lib/api";
import { q } from "@/lib/db";
import { aiEnabled, MODEL } from "@/lib/claude";

export async function GET() {
  try {
    const [r] = await q<{ n: number }>("select count(*)::int as n from users");
    return json({ ok: true, database: process.env.DATABASE_URL ? "postgres" : "pglite (local)", users: r.n, claude: aiEnabled() ? "configured" : "missing ANTHROPIC_API_KEY", model: MODEL });
  } catch (e) {
    return json({ ok: false, error: (e as Error).message }, 500);
  }
}
