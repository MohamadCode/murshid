import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { handle } from "@/lib/api";
import { guardMutation, rateLimit, clearRateLimit, fail } from "@/lib/guard";
import { startSession, homeFor } from "@/lib/auth";
import { one } from "@/lib/db";
import { audit } from "@/lib/audit";

export const dynamic = "force-dynamic";

/**
 * Sign in with a password. Only accounts that have one can use this route —
 * a student who registered with an emailed code has none, and is told to use
 * that method instead. Five wrong attempts lock the address for 15 minutes.
 */
export const POST = handle(async (req: Request) => {
  await guardMutation("auth:pw", 60, 300);
  const { email, password } = await req.json().catch(() => ({}) as any);
  const addr = String(email || "").trim().toLowerCase();
  const pw = String(password || "");
  if (!addr || !pw) fail(400, "اكتب البريد وكلمة المرور.");

  if (!(await rateLimit(`auth:pwfail:${addr}`, 5, 900)))
    fail(429, "تم قفل الحساب مؤقتًا بعد محاولات خاطئة. حاول بعد ١٥ دقيقة أو استخدم رمز البريد.");

  const u = await one<any>(
    "select id, password_hash, coalesce(status,'active') as status from users where lower(email)=$1",
    [addr]
  );
  if (!u || !u.password_hash) {
    await audit(null, "auth.login_failed", { meta: { email: addr, mode: "password", reason: "no-password" } });
    fail(401, "لا توجد كلمة مرور لهذا الحساب. استخدم «رمز عبر البريد».");
  }
  if (u.status === "suspended") fail(403, "هذا الحساب موقوف. تواصل مع إدارة المنصة.");
  if (u.status === "pending") fail(403, "الحساب قيد المراجعة ولم يُعتمد بعد.");
  if (!bcrypt.compareSync(pw, u.password_hash)) {
    await audit(null, "auth.login_failed", { meta: { email: addr, mode: "password" } });
    fail(401, "البريد أو كلمة المرور غير صحيحة.");
  }

  // الدخول صحيح: صفّر عدّاد المحاولات الخاطئة حتى لا تُقفل تسجيلات دخول ناجحة متكررة
  await clearRateLimit(`auth:pwfail:${addr}`);
  const session = await startSession(u.id);
  if (!session) fail(500, "تعذّر بدء الجلسة.");
  await audit(session, "auth.login", { meta: { mode: "password" } });
  return NextResponse.json({ ok: true, home: homeFor(session.role) });
});
