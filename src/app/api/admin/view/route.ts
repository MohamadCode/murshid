import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { handle } from "@/lib/api";
import { apiUser } from "@/lib/auth";
import { guardMutation, fail } from "@/lib/guard";
import { one } from "@/lib/db";
import { VIEW_COOKIE, canViewAs } from "@/lib/viewer";

export const dynamic = "force-dynamic";

/** Staff pick which student's record the student-facing pages should show. */
export const POST = handle(async (req: Request) => {
  const u = await apiUser();
  if (!canViewAs(u)) fail(403, "غير مسموح.");
  await guardMutation("admin:view", 120, 300);
  const { student_id } = await req.json().catch(() => ({}) as any);
  const id = Number(student_id);
  if (!Number.isInteger(id)) fail(400, "طالب غير صحيح.");
  if (!(await one("select 1 from students where user_id=$1", [id]))) fail(404, "الطالب غير موجود.");
  (await cookies()).set(VIEW_COOKIE, String(id), { httpOnly: true, sameSite: "lax", path: "/", maxAge: 86400 });
  return NextResponse.json({ ok: true });
});
