// Matching engines: opportunities, scholarships, study partners, tutors, roommates, career readiness.
import { q } from "./db";
import type { Student } from "./academics";
import { CAREER_PATHS } from "./careers-data";
import { CURRENT_TERM } from "./seed";

const lc = (a: string[]) => new Set((a || []).map((x) => x.toLowerCase()));

export interface Opportunity {
  id: number; company_name: string; title: string; kind: string; majors: string[]; min_gpa: number; min_credits: number;
  skills: string[]; city: string; duration: string; description: string; deadline: string; url: string | null;
}

export function matchOpportunity(s: Student, o: Opportunity) {
  const reasons: { ar: string; en: string; ok: boolean }[] = [];
  let score = 0;
  const majorOk = !o.majors?.length || o.majors.includes(s.major_code);
  score += majorOk ? 30 : 0;
  reasons.push({ ok: majorOk, ar: majorOk ? "التخصص مناسب" : "التخصص غير مطلوب", en: majorOk ? "Major fits" : "Major not targeted" });
  const minG = Number(o.min_gpa || 0);
  const gpaOk = s.gpa >= minG;
  score += gpaOk ? 20 : s.gpa >= minG - 0.2 ? 10 : 0;
  if (minG > 0) reasons.push({ ok: gpaOk, ar: `المعدل المطلوب ${minG} (معدلك ${s.gpa})`, en: `Required GPA ${minG} (yours ${s.gpa})` });
  const crOk = s.credits_done >= (o.min_credits || 0);
  score += crOk ? 15 : 0;
  if (o.min_credits) reasons.push({ ok: crOk, ar: `الساعات المطلوبة ${o.min_credits} (أنجزت ${s.credits_done})`, en: `Required credits ${o.min_credits} (you have ${s.credits_done})` });
  const mine = lc(s.skills);
  const have = (o.skills || []).filter((k) => mine.has(k.toLowerCase()));
  const missing = (o.skills || []).filter((k) => !mine.has(k.toLowerCase()));
  score += o.skills?.length ? Math.round((35 * have.length) / o.skills.length) : 35;
  return { score: Math.min(100, score), have, missing, reasons, eligible: majorOk && gpaOk && crOk };
}

export async function matchedOpportunities(s: Student, kinds?: string[]) {
  const rows = await q<Opportunity>(
    `select id, company_name, title, kind, majors, min_gpa::float as min_gpa, min_credits, skills, city, duration, description, deadline::text as deadline, url
     from opportunities where deadline >= current_date ${kinds ? "and kind = any($1)" : ""} order by deadline`,
    kinds ? [kinds] : []
  );
  return rows.map((o) => ({ ...o, match: matchOpportunity(s, o) })).sort((a, b) => b.match.score - a.match.score);
}

export interface Scholarship {
  id: number; name_ar: string; name_en: string; provider: string; kind: string; amount: string; deadline: string;
  min_gpa: number; majors: string[]; min_level: number; max_level: number; need_based: boolean;
  description_ar: string; description_en: string; documents: string[];
}

export function scholarshipEligibility(s: Student, sc: Scholarship) {
  const missing: { ar: string; en: string }[] = [];
  const met: { ar: string; en: string }[] = [];
  let hard = false;
  const g = Number(sc.min_gpa);
  if (g > 0) {
    if (s.gpa >= g) met.push({ ar: `المعدل ${s.gpa} ≥ ${g}`, en: `GPA ${s.gpa} ≥ ${g}` });
    else {
      missing.push({ ar: `تحتاج رفع المعدل من ${s.gpa} إلى ${g}`, en: `Raise GPA from ${s.gpa} to ${g}` });
      if (g - s.gpa > 0.5) hard = true;
    }
  }
  if (sc.majors?.length) {
    if (sc.majors.includes(s.major_code)) met.push({ ar: "تخصصك ضمن التخصصات المستهدفة", en: "Your major is eligible" });
    else { missing.push({ ar: `مخصصة لتخصصات: ${sc.majors.join("، ")}`, en: `Only for: ${sc.majors.join(", ")}` }); hard = true; }
  }
  if (s.level < sc.min_level) { missing.push({ ar: `تبدأ من المستوى ${sc.min_level}`, en: `Starts at level ${sc.min_level}` }); }
  if (s.level > sc.max_level) { missing.push({ ar: `حتى المستوى ${sc.max_level}`, en: `Up to level ${sc.max_level}` }); hard = true; }
  if (sc.need_based) {
    if (s.financial_need) met.push({ ar: "أفصحت عن حاجة مالية", en: "Financial need declared" });
    else missing.push({ ar: "تتطلب إثبات حاجة مالية (يمكنك الإفصاح بسرية)", en: "Requires proof of financial need (confidential)" });
  }
  if (sc.name_en.includes("Assistive") && !Object.keys(s.accessibility || {}).length && !hard)
    missing.push({ ar: "مخصصة للطلاب المسجلين في مركز ذوي الإعاقة", en: "For students registered with disability services" });
  const status: "eligible" | "partial" | "ineligible" = missing.length === 0 ? "eligible" : hard ? "ineligible" : "partial";
  return { status, missing, met };
}

/** Aid that only registered disability-services students may apply for. */
export function isDisabilityAid(sc: { name_en: string; name_ar: string; provider?: string | null }) {
  return /assistive|disabilit/i.test(sc.name_en) || /ذوي الإعاقة|الأجهزة المساعدة/.test(`${sc.name_ar} ${sc.provider || ""}`);
}

export async function matchedScholarships(s: Student) {
  const rows = await q<Scholarship>(
    `select id,name_ar,name_en,provider,kind,amount,deadline::text as deadline,min_gpa::float as min_gpa,majors,min_level,max_level,need_based,description_ar,description_en,documents
     from scholarships order by deadline`
  );
  // Aid reserved for registered disability-services students is simply not shown
  // to anyone else — an offer you cannot take is noise, not information.
  const registered = Object.keys(s.accessibility || {}).length > 0;
  const visible = registered ? rows : rows.filter((sc) => !isDisabilityAid(sc));
  const order = { eligible: 0, partial: 1, ineligible: 2 };
  return visible.map((sc) => ({ ...sc, elig: scholarshipEligibility(s, sc) })).sort((a, b) => order[a.elig.status] - order[b.elig.status]);
}

export function careerReadiness(s: Student, extras: { applications: number; events: number; hasCv: boolean }) {
  const path = CAREER_PATHS[s.career_goal || ""];
  if (!path) return { percent: 0, have: [], missing: [], path: null };
  const mine = lc(s.skills);
  const have = path.skills.filter((k) => mine.has(k.toLowerCase()));
  const missing = path.skills.filter((k) => !mine.has(k.toLowerCase()));
  let percent = Math.round((have.length / path.skills.length) * 60);
  percent += Math.min(15, Math.round(s.credits_done / 9));
  percent += extras.hasCv ? 10 : 0;
  percent += Math.min(10, extras.applications * 5);
  percent += Math.min(5, extras.events * 2);
  return { percent: Math.min(100, percent), have, missing, path };
}

// ---------- Peer matching ----------
export async function studyPartners(s: Student, courseCode: string) {
  const rows = await q<any>(
    `select u.id, u.name_ar, u.name_en, st.free_slots, st.study_style, st.gpa::float as gpa, st.level
     from enrollments e join students st on st.user_id=e.student_id join users u on u.id=st.user_id
     where e.course_code=$1 and e.term=$2 and e.status='in_progress' and st.consent_matching and u.id<>$3`,
    [courseCode, CURRENT_TERM, s.user_id]
  );
  const mySlots = new Set(s.free_slots || []);
  return rows
    .map((r) => {
      const common = (r.free_slots || []).filter((x: string) => mySlots.has(x));
      const style = r.study_style === s.study_style ? 20 : 0;
      const balance = Math.abs(r.gpa - s.gpa) > 0.6 ? 15 : 5; // mixed levels help each other
      return { ...r, common, score: Math.min(100, common.length * 25 + style + balance) };
    })
    .sort((a, b) => b.score - a.score);
}

export async function tutorsFor(courseCode: string, excludeId: number) {
  return q<any>(
    `select distinct u.id, u.name_ar, u.name_en, e.grade, st.gpa::float as gpa
     from enrollments e join users u on u.id=e.student_id join students st on st.user_id=u.id
     where e.course_code=$1 and e.status='completed' and e.points >= 3.5 and u.id<>$2 order by gpa desc limit 5`,
    [courseCode, excludeId]
  );
}

export async function roommates(s: Student & { roommate?: any }) {
  const me = s.roommate || {};
  const rows = await q<any>(
    `select u.id, u.name_ar, u.name_en, st.roommate, st.major_code, st.level from students st join users u on u.id=st.user_id
     where st.seeking_roommate and st.gender=$1 and u.id<>$2 and st.consent_matching
       and coalesce(st.status,'active') <> 'graduated'`,
    [s.gender, s.user_id]
  );
  return rows
    .map((r) => {
      const o = r.roommate || {};
      const reasons: string[] = [];
      let score = 0;
      if (o.sleep === me.sleep) { score += 30; reasons.push(me.sleep === "early" ? "نوم مبكر" : "سهر"); }
      score += Math.max(0, 5 - Math.abs((o.clean ?? 3) - (me.clean ?? 3))) * 5;
      score += Math.max(0, 5 - Math.abs((o.quiet ?? 3) - (me.quiet ?? 3))) * 5;
      score += Math.max(0, 5 - Math.abs((o.guests ?? 3) - (me.guests ?? 3))) * 2;
      const common = (o.hobbies || []).filter((h: string) => (me.hobbies || []).includes(h));
      score += common.length * 8;
      if (common.length) reasons.push(`اهتمامات مشتركة: ${common.join("، ")}`);
      return { ...r, score: Math.min(100, score), reasons };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 6);
}
