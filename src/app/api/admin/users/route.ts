import { NextResponse } from "next/server";
import { handle } from "@/lib/api";
import { apiUser, revokeSessions, type Role } from "@/lib/auth";
import { guardMutation, fail } from "@/lib/guard";
import { audit } from "@/lib/audit";
import { q, one } from "@/lib/db";
import { requestCode } from "@/lib/auth";
import { normalisePhone } from "@/lib/register";

export const dynamic = "force-dynamic";

const STAFF_ROLES: Role[] = [
  "faculty", "advisor", "counselor", "doctor", "dentist",
  "librarian", "security", "disability", "admin",
];

/** Create a staff member with one or more roles and email them an activation code. */
export const POST = handle(async (req: Request) => {
  const admin = await apiUser(["admin"]);
  await guardMutation("admin:users", 40, 300);
  const b = await req.json().catch(() => ({}) as any);

  const email = String(b.email || "").trim().toLowerCase();
  const name_ar = String(b.name_ar || "").trim();
  const roles: Role[] = Array.isArray(b.roles) ? b.roles.filter((r: Role) => STAFF_ROLES.includes(r)) : [];

  if (!/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(email)) fail(400, "البريد الإلكتروني غير صحيح.");
  if (name_ar.length < 3) fail(400, "اكتب الاسم كاملًا.");
  if (!roles.length) fail(400, "اختر دورًا واحدًا على الأقل.");
  if (await one("select 1 from users where lower(email)=$1", [email])) fail(400, "هذا البريد مسجّل بالفعل.");

  const primary = roles[0];
  const rows = await q<{ id: number }>(
    `insert into users (email, password_hash, name_ar, name_en, role, phone, status)
     values ($1, null, $2, $3, $4, $5, 'active') returning id`,
    [email, name_ar, String(b.name_en || name_ar).trim(), primary, b.phone ? normalisePhone(String(b.phone)) : null]
  );
  const id = rows[0].id;
  for (const r of roles.slice(1)) {
    await q("insert into user_roles (user_id, role, granted_by) values ($1,$2,$3) on conflict do nothing", [id, r, admin.id]);
  }
  const sent = await requestCode(email, "invite");
  await audit(admin, "admin.user_created", { entity: "user", entityId: id, meta: { email, roles } });
  return NextResponse.json({ ok: true, id, ...(sent.ok && (sent as any).devCode ? { devCode: (sent as any).devCode } : {}) });
});

/** Change a user's roles or status. */
export const PATCH = handle(async (req: Request) => {
  const admin = await apiUser(["admin"]);
  await guardMutation("admin:users", 60, 300);
  const b = await req.json().catch(() => ({}) as any);
  const id = Number(b.id);
  if (!Number.isInteger(id)) fail(400, "معرّف غير صحيح.");
  if (id === admin.id && b.status === "suspended") fail(400, "لا يمكنك إيقاف حسابك.");

  if (Array.isArray(b.roles)) {
    const roles: Role[] = b.roles.filter((r: Role) => STAFF_ROLES.includes(r));
    if (!roles.length) fail(400, "اختر دورًا واحدًا على الأقل.");
    await q("update users set role=$2 where id=$1", [id, roles[0]]);
    await q("delete from user_roles where user_id=$1", [id]);
    for (const r of roles.slice(1)) {
      await q("insert into user_roles (user_id, role, granted_by) values ($1,$2,$3) on conflict do nothing", [id, r, admin.id]);
    }
    await revokeSessions(id); // new permissions take effect immediately
    await audit(admin, "admin.roles_changed", { entity: "user", entityId: id, meta: { roles } });
  }

  if (b.status === "active" || b.status === "suspended") {
    await q("update users set status=$2 where id=$1", [id, b.status]);
    if (b.status === "suspended") await revokeSessions(id);
    await audit(admin, "admin.user_suspended", { entity: "user", entityId: id, meta: { status: b.status } });
  }
  return NextResponse.json({ ok: true });
});
