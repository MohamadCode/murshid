import { NextResponse } from "next/server";
import { q, one } from "@/lib/db";
import { chat } from "@/lib/assistant";
import { aiEnabled, MODEL } from "@/lib/claude";

export const maxDuration = 60;
export const dynamic = "force-dynamic";

/**
 * End-to-end self-test of the assistant, without a browser session.
 *   /api/assistant/diag?key=SETUP_KEY&q=your+question
 * Returns timings, the tools that ran, the card types produced and any error.
 */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const key = process.env.SETUP_KEY;
  if (!key || url.searchParams.get("key") !== key) {
    return NextResponse.json({ ok: false, error: "unauthorized" }, { status: 401 });
  }
  const question = url.searchParams.get("q") || "ما المواد التي تنصحني بتسجيلها الفصل القادم؟";
  const lang = url.searchParams.get("lang") === "en" ? "en" : "ar";
  const started = Date.now();
  const steps: { event: string; ms: number }[] = [];
  try {
    const student = await one<{ user_id: number }>("select user_id from students order by user_id limit 1");
    if (!student) return NextResponse.json({ ok: false, error: "no student rows — run /api/setup first" }, { status: 500 });
    const dbMs = Date.now() - started;
    const res = await chat(student.user_id, [{ role: "user", content: question }], lang, (e: any) =>
      steps.push({ event: e.type === "tool" ? `tool:${e.name}` : e.type, ms: Date.now() - started })
    );
    return NextResponse.json({
      ok: true,
      model: MODEL,
      ai_enabled: aiEnabled(),
      student_id: student.user_id,
      db_ms: dbMs,
      total_ms: Date.now() - started,
      steps,
      tools: res.tools,
      cards: res.cards.map((c) => c.type),
      reply_chars: res.reply.length,
      reply_preview: res.reply.slice(0, 400),
    });
  } catch (e) {
    return NextResponse.json(
      { ok: false, total_ms: Date.now() - started, steps, error: (e as Error).message, stack: (e as Error).stack?.split("\n").slice(0, 6) },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  return GET(req);
}

// keep `q` imported for tree-shaking safety in edge cases
void q;
