/**
 * Whose student record is this page showing?
 *
 * A student always sees their own. Staff — an administrator, an academic
 * advisor, a faculty member — see whichever student they picked, so every
 * student-facing screen works for them instead of crashing on a missing row.
 */
import { cookies } from "next/headers";
import { getStudent, type Student } from "./academics";
import { one, q } from "./db";
import type { SessionUser } from "./auth";

export const VIEW_COOKIE = "murshid_view";

/** Roles allowed to look at the product through a student's eyes. */
export const CAN_VIEW_AS: string[] = ["admin", "advisor", "faculty", "counselor", "doctor", "dentist", "disability", "librarian", "security"];

export function canViewAs(u: SessionUser) {
  return !u.roles.includes("student") && u.roles.some((r) => CAN_VIEW_AS.includes(r));
}

export async function viewedStudentId(u: SessionUser): Promise<number | null> {
  if (u.roles.includes("student")) return u.id;
  if (!canViewAs(u)) return null;
  const picked = (await cookies()).get(VIEW_COOKIE)?.value;
  if (picked) {
    const id = Number(picked);
    if (Number.isInteger(id) && (await one("select 1 from students where user_id=$1", [id]))) return id;
  }
  const first = await one<{ user_id: number }>(
    "select user_id from students where coalesce(status,'active')='active' order by user_id limit 1"
  );
  return first?.user_id ?? null;
}

/** A record shaped like a student, so a page never has to handle null. */
function placeholder(u: SessionUser): Student {
  return {
    user_id: u.id, name_ar: u.name_ar, name_en: u.name_en, email: u.email,
    student_no: "—", major_code: "CS", major_ar: "—", major_en: "—", total_credits: 69,
    level: 1, gpa: 0, prev_gpa: null, credits_done: 0, max_credits: 15, attendance_rate: 1,
    warnings: 0, skills: [], career_goal: null, interests: [], consent_wellbeing: false,
  } as unknown as Student;
}

/** The student this request is about. Never null, never throws. */
export async function viewStudent(u: SessionUser): Promise<Student> {
  const id = await viewedStudentId(u);
  if (id == null) return placeholder(u);
  return (await getStudent(id)) ?? placeholder(u);
}

/** True when the signed-in person is looking at somebody else's record. */
export async function isViewingOther(u: SessionUser): Promise<boolean> {
  if (u.roles.includes("student")) return false;
  return (await viewedStudentId(u)) != null;
}

export async function studentOptions() {
  return q<{ user_id: number; name_ar: string; name_en: string; student_no: string; level: number; major_code: string }>(
    `select s.user_id, u.name_ar, u.name_en, s.student_no, s.level, s.major_code
       from students s join users u on u.id = s.user_id
      where coalesce(s.status,'active') = 'active'
      order by s.student_no limit 300`
  );
}
