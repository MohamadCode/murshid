// Academic advising logic: risk score, course recommendations, graduation plan, what-if GPA.
import { q, one } from "./db";
import { CURRENT_TERM } from "./seed";
import { CAREER_PATHS } from "./careers-data";

export interface Student {
  user_id: number;
  name_ar: string;
  name_en: string;
  email: string;
  student_no: string;
  major_code: string;
  major_ar: string;
  major_en: string;
  total_credits: number;
  level: number;
  gpa: number;
  prev_gpa: number | null;
  credits_done: number;
  max_credits: number;
  attendance_rate: number;
  warnings: number;
  skills: string[];
  career_goal: string | null;
  interests: string[];
  consent_wellbeing: boolean;
  consent_matching: boolean;
  financial_need: boolean;
  advisor_id: number | null;
  is_new: boolean;
  points: number;
  gender: string;
  free_slots: string[];
  study_style: string | null;
  accessibility: Record<string, any>;
}

export interface Course {
  code: string;
  name_ar: string;
  name_en: string;
  credits: number;
  major_code: string | null;
  level: number;
  type: string;
  prereqs: string[];
  skills: string[];
  description_ar: string;
}

export async function getStudent(uid: number): Promise<Student | null> {
  const s = await one<any>(
    `select s.*, u.name_ar, u.name_en, u.email, m.name_ar as major_ar, m.name_en as major_en, coalesce(m.total_credits, 132) as total_credits
     from students s join users u on u.id=s.user_id left join majors m on m.code=s.major_code where s.user_id=$1`,
    [uid]
  );
  if (!s) return null;
  return { ...s, total_credits: Number(s.total_credits) || 132, gpa: Number(s.gpa), prev_gpa: s.prev_gpa == null ? null : Number(s.prev_gpa), attendance_rate: Number(s.attendance_rate) };
}

export async function getTranscript(uid: number) {
  return q<{ course_code: string; term: string; grade: string | null; points: number | null; status: string; name_ar: string; name_en: string; credits: number }>(
    `select e.course_code, e.term, e.grade, e.points::float as points, e.status, c.name_ar, c.name_en, c.credits
     from enrollments e join courses c on c.code=e.course_code where e.student_id=$1 order by e.term, e.course_code`,
    [uid]
  );
}

export async function allCourses(): Promise<Course[]> {
  return q<Course>("select * from courses order by level, code");
}

export interface RiskFactor { ar: string; en: string; points: number }
export interface Risk { score: number; level: "low" | "medium" | "high"; factors: RiskFactor[] }

export async function computeRisk(s: Student, transcript?: Awaited<ReturnType<typeof getTranscript>>): Promise<Risk> {
  const tr = transcript ?? (await getTranscript(s.user_id));
  const f: RiskFactor[] = [];
  // طالب مستجد لم تُرصد له تقديرات بعد: معدله صفر لأنه لم يدرس، لا لأنه متعثر.
  // احتساب ذلك خطرًا يُغرق لوحة المرشد بتنبيهات لا معنى لها.
  const graded = s.credits_done > 0 || tr.some((t) => t.status === "completed" || t.status === "failed");
  if (graded) {
    if (s.gpa < 2) f.push({ ar: `المعدل ${s.gpa} أقل من ٢٫٠ (خطر الإنذار الأكاديمي)`, en: `GPA ${s.gpa} is below 2.0 (probation risk)`, points: 35 });
    else if (s.gpa < 2.5) f.push({ ar: `المعدل ${s.gpa} منخفض`, en: `Low GPA (${s.gpa})`, points: 20 });
  }
  if (s.prev_gpa != null && s.prev_gpa - s.gpa >= 0.3)
    f.push({ ar: `هبوط المعدل من ${s.prev_gpa} إلى ${s.gpa}`, en: `GPA dropped from ${s.prev_gpa} to ${s.gpa}`, points: 15 });
  const failed = tr.filter((t) => t.status === "failed");
  const repeated = failed.filter((t) => !tr.some((x) => x.course_code === t.course_code && x.status === "completed"));
  if (repeated.length)
    f.push({ ar: `رسوب في ${repeated.length} مقرر لم يُنجز بعد (${repeated.map((r) => r.course_code).join("، ")})`, en: `${repeated.length} failed course(s) not yet passed (${repeated.map((r) => r.course_code).join(", ")})`, points: Math.min(30, repeated.length * 10) });
  if (s.attendance_rate < 0.75) f.push({ ar: `نسبة الحضور ${Math.round(s.attendance_rate * 100)}٪ (قريبة من الحرمان)`, en: `Attendance ${Math.round(s.attendance_rate * 100)}% (near denial)`, points: 25 });
  else if (s.attendance_rate < 0.85) f.push({ ar: `نسبة الحضور ${Math.round(s.attendance_rate * 100)}٪`, en: `Attendance ${Math.round(s.attendance_rate * 100)}%`, points: 15 });
  if (s.warnings > 0) f.push({ ar: `${s.warnings} إنذار أكاديمي`, en: `${s.warnings} academic warning(s)`, points: s.warnings * 10 });
  const lowGrades = tr.filter((t) => t.points != null && t.points > 0 && t.points < 2).length;
  if (lowGrades) f.push({ ar: `${lowGrades} مقرر بتقدير D`, en: `${lowGrades} course(s) with a D grade`, points: lowGrades * 5 });
  const score = Math.min(100, f.reduce((a, b) => a + b.points, 0));
  return { score, level: score >= 60 ? "high" : score >= 30 ? "medium" : "low", factors: f };
}

function statusSets(tr: Awaited<ReturnType<typeof getTranscript>>) {
  const passed = new Set(tr.filter((t) => t.status === "completed").map((t) => t.course_code));
  const inProgress = new Set(tr.filter((t) => t.status === "in_progress").map((t) => t.course_code));
  const failed = new Set(tr.filter((t) => t.status === "failed" && !passed.has(t.course_code)).map((t) => t.course_code));
  return { passed, inProgress, failed };
}

export interface Recommendation {
  code: string;
  name_ar: string;
  name_en: string;
  credits: number;
  type: string;
  priority: number;
  reasons: { ar: string; en: string }[];
}

/** Recommend courses for next term. In-progress courses are assumed passed. */
export async function recommendCourses(s: Student): Promise<{ list: Recommendation[]; maxCredits: number; note?: { ar: string; en: string } }> {
  const tr = await getTranscript(s.user_id);
  const courses = await allCourses();
  const { passed, inProgress, failed } = statusSets(tr);
  const done = new Set([...passed, ...inProgress]);
  const risk = await computeRisk(s, tr);
  const goalSkills = new Set((CAREER_PATHS[s.career_goal || ""]?.skills || []).map((x) => x.toLowerCase()));
  const unlocks = (code: string) => courses.filter((c) => c.prereqs.includes(code)).length;

  const out: Recommendation[] = [];
  for (const c of courses) {
    if (c.major_code && c.major_code !== s.major_code) continue;
    if (inProgress.has(c.code)) continue;
    if (passed.has(c.code)) continue;
    const prereqOk = c.prereqs.every((p) => done.has(p));
    if (!prereqOk) continue;
    if (c.code === "CS399" && s.credits_done < 100) continue;
    const reasons: Recommendation["reasons"] = [];
    let priority = 50 - c.level * 3;
    if (failed.has(c.code)) {
      priority += 40;
      reasons.push({ ar: "رسبت فيه سابقًا؛ إعادته تُحسّن معدلك مباشرة", en: "Previously failed; retaking it directly improves your GPA" });
    }
    const u = unlocks(c.code);
    if (u > 0) {
      priority += u * 6;
      reasons.push({ ar: `متطلب سابق لـ ${u} مقرر لاحق`, en: `Prerequisite for ${u} later course(s)` });
    }
    if (c.type === "core" || c.type === "university") {
      priority += 10;
      // «متأخر» إنما يصحّ إذا تجاوز الطالب مستوى المقرر فعلًا — لا للمستجد في مقررات مستواه.
      if (c.level < s.level) reasons.push({ ar: `مقرر إجباري من المستوى ${c.level} (متأخر في خطتك)`, en: `Required level-${c.level} course (behind plan)` });
      else if (c.level === s.level) reasons.push({ ar: `مقرر إجباري من مستواك الحالي (${c.level})`, en: `Required course at your current level (${c.level})` });
      else reasons.push({ ar: "مقرر إجباري في خطتك", en: "Required course in your plan" });
    }
    const match = c.skills.filter((k) => goalSkills.has(k.toLowerCase()));
    if (match.length) {
      priority += 8 * match.length;
      reasons.push({ ar: `يدعم هدفك المهني (${match.join("، ")})`, en: `Supports your career goal (${match.join(", ")})` });
    }
    if (c.type === "elective" && !match.length) priority -= 15;
    out.push({ code: c.code, name_ar: c.name_ar, name_en: c.name_en, credits: c.credits, type: c.type, priority, reasons });
  }
  out.sort((a, b) => b.priority - a.priority);
  const maxCredits = risk.level === "high" ? 12 : risk.level === "medium" ? Math.min(15, s.max_credits) : s.max_credits;
  let total = 0;
  const list: Recommendation[] = [];
  for (const r of out) {
    if (total + r.credits > maxCredits) continue;
    list.push(r);
    total += r.credits;
  }
  const note =
    risk.level !== "low"
      ? {
          ar: `بسبب مؤشر الخطر (${risk.level === "high" ? "مرتفع" : "متوسط"}) نقترح ألا يتجاوز عبؤك ${maxCredits} ساعة هذا الفصل.`,
          en: `Given your ${risk.level} risk level we suggest at most ${maxCredits} credits this term.`,
        }
      : undefined;
  return { list, maxCredits, note };
}

/** Semester-by-semester plan until graduation (greedy, prerequisite-aware). */
export async function graduationPlan(s: Student) {
  const tr = await getTranscript(s.user_id);
  const courses = await allCourses();
  const { passed, inProgress } = statusSets(tr);
  const done = new Set([...passed, ...inProgress]);
  const goalSkills = new Set((CAREER_PATHS[s.career_goal || ""]?.skills || []).map((x) => x.toLowerCase()));
  const electives = courses
    .filter((c) => c.major_code === s.major_code && c.type === "elective")
    .sort((a, b) => b.skills.filter((k) => goalSkills.has(k.toLowerCase())).length - a.skills.filter((k) => goalSkills.has(k.toLowerCase())).length)
    .slice(0, 3)
    .map((c) => c.code);
  let remaining = courses.filter(
    (c) => !done.has(c.code) && ((c.major_code === s.major_code && (c.type !== "elective" || electives.includes(c.code))) || c.major_code === null)
  );
  const terms: { term: string; courses: { code: string; name_ar: string; name_en: string; credits: number }[]; credits: number }[] = [];
  const termNames = ["2027-SP", "2027-SU", "2027-FA", "2028-SP", "2028-FA", "2029-SP", "2029-FA", "2030-SP"];
  let credits = s.credits_done + tr.filter((t) => t.status === "in_progress").reduce((a, t) => a + t.credits, 0);
  for (const term of termNames) {
    if (!remaining.length) break;
    const summer = term.endsWith("SU");
    const cap = summer ? 7 : 16;
    const avail = remaining
      .filter((c) => c.prereqs.every((p) => done.has(p)) && (c.code !== "CS399" || credits >= 100) && (c.code !== "CS399" || !summer))
      .sort((a, b) => a.level - b.level);
    const chosen: typeof avail = [];
    let sum = 0;
    for (const c of avail) {
      if (c.code === "CS399") {
        if (chosen.length === 0) { chosen.push(c); sum += c.credits; break; }
        continue;
      }
      if (sum + c.credits <= cap) { chosen.push(c); sum += c.credits; }
    }
    if (!chosen.length) continue;
    chosen.forEach((c) => done.add(c.code));
    credits += sum;
    remaining = remaining.filter((c) => !chosen.includes(c));
    terms.push({ term, credits: sum, courses: chosen.map((c) => ({ code: c.code, name_ar: c.name_ar, name_en: c.name_en, credits: c.credits })) });
  }
  return { terms, electives, unscheduled: remaining.map((c) => c.code) };
}

export function whatIf(gpa: number, credits: number, planned: { credits: number; points: number }[], target?: number) {
  const C = planned.reduce((a, p) => a + p.credits, 0);
  const P = planned.reduce((a, p) => a + p.credits * p.points, 0);
  const newGpa = C ? (gpa * credits + P) / (credits + C) : gpa;
  let required: number | null = null;
  if (target != null && C > 0) required = (target * (credits + C) - gpa * credits) / C;
  return { newGpa: Math.round(newGpa * 100) / 100, required: required == null ? null : Math.round(required * 100) / 100, feasible: required == null ? null : required <= 4 };
}

export const GRADE_POINTS: Record<string, number> = { "A+": 4, A: 3.75, "B+": 3.5, B: 3, "C+": 2.5, C: 2, "D+": 1.5, D: 1, F: 0 };

export async function currentTermCourses(uid: number) {
  return q<any>(
    `select e.course_code, c.name_ar, c.name_en, c.credits, s.days, s.start_min, s.end_min, r.room_no, b.code as building_code, b.name_ar as building_ar, b.name_en as building_en
     from enrollments e join courses c on c.code=e.course_code
     left join sections s on s.course_code=e.course_code and s.term=$2
     left join rooms r on r.id=s.room_id left join buildings b on b.id=r.building_id
     where e.student_id=$1 and e.status='in_progress'`,
    [uid, CURRENT_TERM]
  );
}
