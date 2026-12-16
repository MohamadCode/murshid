import { NextResponse } from "next/server";
import { q } from "@/lib/db";

export const dynamic = "force-dynamic";

/** Browser-side crash reports, so a production-only error can be read back without Vercel logs. */
export async function POST(req: Request) {
  try {
    const b = await req.json();
    await q("insert into ai_feedback (user_id, question, answer) values ($1,$2,$3)", [
      0,
      `client-error:${String(b?.where || "?").slice(0, 60)}`,
      JSON.stringify(b).slice(0, 6000),
    ]);
  } catch {
    /* never fail the browser */
  }
  return NextResponse.json({ ok: true });
}

/** /api/client-error?key=SETUP_KEY — the last 20 browser errors, newest first. */
export async function GET(req: Request) {
  const url = new URL(req.url);
  if (!process.env.SETUP_KEY || url.searchParams.get("key") !== process.env.SETUP_KEY) {
    return NextResponse.json({ ok: false, error: "unauthorized" }, { status: 401 });
  }
  const rows = await q(
    "select id, question, answer, created_at from ai_feedback where question like 'client-error:%' order by id desc limit 20"
  );
  return NextResponse.json({
    ok: true,
    count: rows.length,
    errors: rows.map((r: any) => {
      let d: any = {};
      try { d = JSON.parse(r.answer); } catch {}
      return { id: r.id, at: r.created_at, where: d.where, message: d.message, stack: d.stack, componentStack: d.extra, url: d.url };
    }),
  });
}

export async function DELETE(req: Request) {
  const url = new URL(req.url);
  if (!process.env.SETUP_KEY || url.searchParams.get("key") !== process.env.SETUP_KEY) {
    return NextResponse.json({ ok: false, error: "unauthorized" }, { status: 401 });
  }
  await q("delete from ai_feedback where question like 'client-error:%'");
  return NextResponse.json({ ok: true });
}
