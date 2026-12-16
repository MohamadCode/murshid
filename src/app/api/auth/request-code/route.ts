import { NextResponse } from "next/server";
import { handle } from "@/lib/api";
import { guardMutation, rateLimit, fail } from "@/lib/guard";
import { requestCode } from "@/lib/auth";
import { one } from "@/lib/db";
import { audit } from "@/lib/audit";
import { validateStudent, validateOrg } from "@/lib/register";

export const dynamic = "force-dynamic";

/**
 * POST { mode: "login" | "register-student" | "register-org", email, draft? }
 * Issues a one-time code. For registrations the whole draft is validated now and
 * parked with the code, so no half-created account can ever exist.
 */
export const POST = handle(async (req: Request) => {
  await guardMutation("auth:req", 60, 300);
  const body = await req.json().catch(() => ({}));
  const mode = String(body.mode || "login");
  const email = String(body.email || "").trim().toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(email)) fail(400, "البريد الإلكتروني غير صحيح.");

  // Per-address limit on top of the per-IP one: 3 codes every 15 minutes.
  if (!(await rateLimit(`auth:addr:${email}`, 3, 900)))
    fail(429, "طلبت رموزًا كثيرة. انتظر ١٥ دقيقة ثم حاول مجددًا.");

  if (mode === "login") {
    const u = await one<any>("select id, coalesce(status,'active') as status from users where lower(email)=$1", [email]);
    // Never reveal whether an address is registered.
    if (!u || u.status === "suspended") {
      await audit(null, "auth.code_requested", { meta: { email, outcome: "unknown_or_suspended" } });
      return NextResponse.json({ ok: true });
    }
    const r = await requestCode(email, "login");
    if (!r.ok) fail(502, r.error);
    await audit({ id: u.id, email }, "auth.code_requested", { meta: { mode } });
    return NextResponse.json({ ok: true, ...(r.devCode ? { devCode: r.devCode } : {}) });
  }

  if (mode === "register-student") {
    const err = await validateStudent(body.draft || {});
    if (err) fail(400, err);
    const r = await requestCode(email, "register", { kind: "student", draft: body.draft });
    if (!r.ok) fail(502, r.error);
    await audit(null, "auth.code_requested", { meta: { mode, email } });
    return NextResponse.json({ ok: true, ...(r.devCode ? { devCode: r.devCode } : {}) });
  }

  if (mode === "register-org") {
    const err = await validateOrg(body.draft || {});
    if (err) fail(400, err);
    const r = await requestCode(email, "register", { kind: "org", draft: body.draft });
    if (!r.ok) fail(502, r.error);
    await audit(null, "auth.code_requested", { meta: { mode, email } });
    return NextResponse.json({ ok: true, ...(r.devCode ? { devCode: r.devCode } : {}) });
  }

  fail(400, "طلب غير معروف.");
});
