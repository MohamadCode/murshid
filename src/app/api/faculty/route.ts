import { apiUser } from "@/lib/auth";
import { handle, json } from "@/lib/api";
import { q, one } from "@/lib/db";
import { notify } from "@/lib/notify";
import { CURRENT_TERM } from "@/lib/seed";

const ATTENDANCE_SESSIONS = 30;

async function refreshAttendance(studentId: number) {
  const rows = await q<{ absences: number }>("select coalesce(absences,0) as absences from enrollments where student_id=$1 and status='in_progress'", [studentId]);
  if (!rows.length) return;
  const rate = rows.reduce((a, r) => a + Math.max(0, 1 - r.absences / ATTENDANCE_SESSIONS), 0) / rows.length;
  await q("update students set attendance_rate=$1 where user_id=$2", [Math.round(rate * 100) / 100, studentId]);
}

/** Record attendance / current grade for a student in one of my sections. */
export const PATCH = handle(async (req: Request) => {
  const u = await apiUser(["faculty"]);
  const { enrollment_id, absences, grade } = await req.json();
  const e = await one<any>(
    `select e.id, e.student_id from enrollments e join sections s on s.id = e.section_id
     where e.id=$1 and (s.instructor_id=$2 or $3)`,
    [enrollment_id, u.id, u.role === "admin"]
  );
  if (!e) return json({ error: "forbidden" }, 403);
  await q("update enrollments set absences = coalesce($1, absences), grade = coalesce($2, grade) where id=$3", [
    absences == null ? null : Math.max(0, Math.min(ATTENDANCE_SESSIONS, Number(absences))),
    grade === undefined ? null : grade || null,
    enrollment_id,
  ]);
  await refreshAttendance(e.student_id);
  return json({ ok: true });
});

/** Flag a struggling student to their academic advisor (and optionally the counseling center). */
export const POST = handle(async (req: Request) => {
  const u = await apiUser(["faculty"]);
  const { student_id, note, course, wellbeing } = await req.json();
  const st = await one<any>("select s.advisor_id, us.name_ar from students s join users us on us.id=s.user_id where s.user_id=$1", [student_id]);
  if (!st) return json({ error: "not found" }, 404);
  const body = `${course ? `[${course}] ` : ""}${String(note || "").slice(0, 500)}`;
  if (st.advisor_id) {
    await q("insert into messages (from_id, to_id, body) values ($1,$2,$3)", [u.id, st.advisor_id, `تنبيه من عضو هيئة التدريس عن ${st.name_ar}: ${body}`]);
    await notify(st.advisor_id, `تنبيه أكاديمي من ${u.name_ar}`, `${st.name_ar} — ${body}`, "/advisor");
  }
  if (wellbeing) {
    await q("insert into wellbeing_alerts (student_id, level, source, reason, shared) values ($1, 1, 'faculty', $2, true)", [student_id, `ملاحظة من عضو هيئة التدريس: ${body}`]);
    await notify((await one<{ id: number }>("select id from users where role='counselor' limit 1"))!.id, "ملاحظة من عضو هيئة التدريس", st.name_ar, "/health");
  }
  await notify(student_id, `رسالة من ${u.name_ar}`, "تواصل مع مرشدك الأكاديمي لمتابعة وضعك في المقرر", "/notifications");
  return json({ ok: true });
});

export const GET = handle(async () => {
  const u = await apiUser(["faculty"]);
  return json(await q("select id, course_code, section_no from sections where instructor_id=$1 and term=$2", [u.id, CURRENT_TERM]));
});
