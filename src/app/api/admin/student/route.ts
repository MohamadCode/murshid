import { NextResponse } from "next/server";
import { handle } from "@/lib/api";
import { apiUser } from "@/lib/auth";
import { guardMutation, fail } from "@/lib/guard";
import { audit } from "@/lib/audit";
import { q, one } from "@/lib/db";
import { GRADE_POINTS } from "@/lib/academics";
import { PLAN_BY_CODE } from "@/lib/curriculum";

export const dynamic = "force-dynamic";

const EDITORS = ["admin", "advisor"];
const guardRole = (roles: string[]) => {
  if (!roles.some((r) => EDITORS.includes(r))) fail(403, "غير مسموح.");
};

/**
 * Recompute the record from the transcript, so the GPA and the credit count
 * can never drift away from the courses that actually produced them.
 */
async function recompute(studentId: number) {
  const rows = await q<{ course_code: string; grade: string | null; points: string | null; status: string }>(
    "select course_code, grade, points, status from enrollments where student_id=$1",
    [studentId]
  );
  let qp = 0, gradedCredits = 0, earned = 0;
  for (const r of rows) {
    const cr = PLAN_BY_CODE.get(r.course_code)?.credits ?? 3;
    if (r.status === "completed" || r.status === "failed") {
      const pts = r.points != null ? Number(r.points) : GRADE_POINTS[String(r.grade || "").toUpperCase()] ?? 0;
      qp += pts * cr;
      gradedCredits += cr;
      if (r.status === "completed") earned += cr;
    }
  }
  const gpa = gradedCredits ? Math.round((qp / gradedCredits) * 100) / 100 : 0;
  await q("update students set gpa=$2, credits_done=$3 where user_id=$1", [studentId, gpa, earned]);
  return { gpa, credits_done: earned };
}

/** PATCH — profile fields, or a transcript row, or the activity list. */
export const PATCH = handle(async (req: Request) => {
  const u = await apiUser();
  guardRole(u.roles);
  await guardMutation("admin:student", 120, 300);
  const b = await req.json().catch(() => ({}) as any);
  const id = Number(b.student_id);
  if (!Number.isInteger(id) || !(await one("select 1 from students where user_id=$1", [id])))
    fail(400, "طالب غير صحيح.");

  // ---- profile ----
  if (b.profile) {
    const p = b.profile;
    const level = Math.max(1, Math.min(8, Number(p.level) || 1));
    await q(
      `update students set level=$2, max_credits=$3, attendance_rate=$4, warnings=$5,
              career_goal=$6, skills=$7, accessibility=$8, financial_need=$9, prev_gpa=$10
         where user_id=$1`,
      [
        id, level,
        Math.max(0, Math.min(24, Number(p.max_credits) || 15)),
        Math.max(0, Math.min(1, Number(p.attendance_rate) || 1)),
        Math.max(0, Math.min(5, Number(p.warnings) || 0)),
        String(p.career_goal || "").trim() || null,
        Array.isArray(p.skills) ? p.skills.slice(0, 40).map(String) : [],
        JSON.stringify(p.accessibility || {}),
        !!p.financial_need,
        p.prev_gpa === "" || p.prev_gpa == null ? null : Number(p.prev_gpa),
      ]
    );
    await audit(u, "admin.student_profile", { entity: "student", entityId: id });
  }

  // ---- one transcript row ----
  if (b.enrollment) {
    const e = b.enrollment;
    const code = String(e.course_code || "").toUpperCase();
    if (!PLAN_BY_CODE.has(code) && !(await one("select 1 from courses where code=$1", [code])))
      fail(400, "رمز المقرر غير معروف.");
    const status = ["completed", "failed", "in_progress"].includes(e.status) ? e.status : "completed";
    const grade = status === "in_progress" ? null : String(e.grade || "").toUpperCase() || null;
    if (grade && !(grade in GRADE_POINTS)) fail(400, "تقدير غير صحيح.");
    const points = grade ? GRADE_POINTS[grade] : null;
    const term = String(e.term || "").trim() || null;

    if (e.id) {
      await q("update enrollments set course_code=$2, term=$3, grade=$4, points=$5, status=$6 where id=$1 and student_id=$7",
        [Number(e.id), code, term, grade, points, status, id]);
    } else {
      await q("insert into enrollments (student_id, course_code, term, grade, points, status) values ($1,$2,$3,$4,$5,$6)",
        [id, code, term, grade, points, status]);
    }
    const res = await recompute(id);
    await audit(u, "admin.transcript_changed", { entity: "student", entityId: id, meta: { code, grade, status } });
    return NextResponse.json({ ok: true, ...res });
  }

  // ---- activities: courses, competitions, volunteering ----
  if (Array.isArray(b.activities)) {
    const clean = b.activities.slice(0, 60).map((a: any) => ({
      kind: ["course", "competition", "workshop", "volunteer", "job", "coop"].includes(a.kind) ? a.kind : "course",
      title: String(a.title || "").slice(0, 160),
      org: String(a.org || "").slice(0, 120),
      date: String(a.date || "").slice(0, 20),
      note: String(a.note || "").slice(0, 300),
    })).filter((a: any) => a.title);
    await q("update students set activities=$2 where user_id=$1", [id, JSON.stringify(clean)]);
    await audit(u, "admin.activities_changed", { entity: "student", entityId: id, meta: { count: clean.length } });
  }

  const res = await recompute(id);
  return NextResponse.json({ ok: true, ...res });
});

/** DELETE ?enrollment=<id>&student=<id> — remove a transcript row. */
export const DELETE = handle(async (req: Request) => {
  const u = await apiUser();
  guardRole(u.roles);
  await guardMutation("admin:student", 120, 300);
  const sp = new URL(req.url).searchParams;
  const eid = Number(sp.get("enrollment"));
  const sid = Number(sp.get("student"));
  if (!Number.isInteger(eid) || !Number.isInteger(sid)) fail(400, "طلب غير صحيح.");
  await q("delete from enrollments where id=$1 and student_id=$2", [eid, sid]);
  const res = await recompute(sid);
  await audit(u, "admin.transcript_changed", { entity: "student", entityId: sid, meta: { removed: eid } });
  return NextResponse.json({ ok: true, ...res });
});
