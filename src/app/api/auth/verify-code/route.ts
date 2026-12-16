import { NextResponse } from "next/server";
import { handle } from "@/lib/api";
import { guardMutation, fail } from "@/lib/guard";
import { verifyCode, startSession, homeFor } from "@/lib/auth";
import { one } from "@/lib/db";
import { audit } from "@/lib/audit";
import { createStudent, createOrg, validateStudent, validateOrg } from "@/lib/register";

export const dynamic = "force-dynamic";

/** POST { mode, email, code } — on success starts the session (except for employers awaiting review). */
export const POST = handle(async (req: Request) => {
  await guardMutation("auth:verify", 60, 300);
  const body = await req.json().catch(() => ({}));
  const mode = String(body.mode || "login");
  const email = String(body.email || "").trim().toLowerCase();
  const code = String(body.code || "").trim();
  if (!/^\d{4,8}$/.test(code)) fail(400, "اكتب الرمز المكوّن من ٦ أرقام.");

  if (mode === "login") {
    const r = await verifyCode(email, code, "login");
    if (!r.ok) {
      await audit(null, "auth.login_failed", { meta: { email } });
      fail(400, r.error);
    }
    const u = await one<any>("select id, role from users where lower(email)=$1", [email]);
    if (!u) fail(400, "تعذّر العثور على الحساب.");
    const session = await startSession(u.id);
    if (!session) fail(400, "تعذّر بدء الجلسة.");
    await audit(session, "auth.login", {});
    return NextResponse.json({ ok: true, home: homeFor(session.role), name: session.name_ar });
  }

  const r = await verifyCode(email, code, "register");
  if (!r.ok) fail(400, r.error);
  const { kind, draft } = r.payload || {};

  if (kind === "student") {
    // Re-validate: the draft sat in the database between the two steps.
    const err = await validateStudent(draft || {});
    if (err) fail(400, err);
    const id = await createStudent(draft);
    const session = await startSession(id);
    await audit(session, "auth.register", { entity: "user", entityId: id });
    return NextResponse.json({ ok: true, home: "/dashboard", name: session?.name_ar });
  }

  if (kind === "org") {
    const err = await validateOrg(draft || {});
    if (err) fail(400, err);
    const id = await createOrg(draft);
    await audit({ id, email }, "auth.register_org", { entity: "organization", entityId: id });
    // No session: an employer account is dormant until an administrator approves it.
    return NextResponse.json({ ok: true, pending: true });
  }

  fail(400, "طلب غير معروف.");
});
