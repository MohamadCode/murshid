import { NextResponse } from "next/server";
import { handle } from "@/lib/api";
import { apiUser, logout } from "@/lib/auth";
import { guardMutation, fail } from "@/lib/guard";
import { audit } from "@/lib/audit";
import { q } from "@/lib/db";
import { PRIVACY_VERSION } from "@/lib/university";

export const dynamic = "force-dynamic";

/** Export everything we hold about the signed-in user (PDPL right of access). */
export const GET = handle(async () => {
  const u = await apiUser();
  const pick = async (label: string, sql: string) => [label, await q(sql, [u.id])] as const;
  const parts = await Promise.all([
    pick("account", "select id, email, name_ar, name_en, role, phone, created_at, last_login_at from users where id=$1"),
    pick("student", "select * from students where user_id=$1"),
    pick("enrollments", "select course_code, term, grade, status, absences from enrollments where student_id=$1"),
    pick("consents", "select kind, granted, version, created_at from consents where user_id=$1"),
    pick("applications", "select opportunity_id, status, match, created_at from applications where student_id=$1"),
    pick("appointments", "select kind, starts_at, status from appointments where student_id=$1"),
    pick("notifications", "select title, created_at, read from notifications where user_id=$1"),
  ]);
  await audit(u, "account.exported", {});
  return new NextResponse(JSON.stringify(Object.fromEntries(parts), null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="murshid-my-data.json"`,
    },
  });
});

/** Permanent deletion. Cascades remove every child row; the audit trail keeps no name. */
export const DELETE = handle(async (req: Request) => {
  const u = await apiUser();
  await guardMutation("account:delete", 5, 3600);
  const { confirm } = await req.json().catch(() => ({}) as any);
  if (String(confirm || "").trim() !== "حذف") fail(400, "اكتب كلمة «حذف» للتأكيد.");
  if (u.roles.includes("admin")) fail(400, "لا يمكن حذف حساب مدير النظام من هنا.");

  await audit(u, "account.deleted", { entity: "user", entityId: u.id, meta: { roles: u.roles } });
  // Detach the audit trail from the person before the row disappears.
  await q("update audit_log set actor_email = null, ip = null where actor_id = $1", [u.id]);
  await q("delete from users where id=$1", [u.id]);
  await logout();
  return NextResponse.json({ ok: true });
});

/** Grant or withdraw an optional consent. */
export const PATCH = handle(async (req: Request) => {
  const u = await apiUser();
  await guardMutation("account:consent", 20, 300);
  const b = await req.json().catch(() => ({}) as any);
  const kind = String(b.kind || "");
  if (!["wellbeing_share", "employer_share", "matching"].includes(kind)) fail(400, "موافقة غير معروفة.");
  const granted = !!b.granted;
  await q("insert into consents (user_id, kind, granted, version) values ($1,$2,$3,$4)", [u.id, kind, granted, PRIVACY_VERSION]);
  if (kind === "wellbeing_share") await q("update students set consent_wellbeing=$2 where user_id=$1", [u.id, granted]);
  if (kind === "matching") await q("update students set consent_matching=$2 where user_id=$1", [u.id, granted]);
  await audit(u, granted ? "consent.granted" : "consent.withdrawn", { meta: { kind } });
  return NextResponse.json({ ok: true });
});
