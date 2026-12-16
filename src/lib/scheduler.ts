// Conflict-free timetable builder (constraint search). Deterministic code — the LLM only explains results.
import { q } from "./db";
import { NEXT_TERM } from "./seed";
import { walkMinutes } from "./campus";
import { getTranscript } from "./academics";

export interface Section {
  id: number; course_code: string; section_no: string; instructor: string; days: string[];
  start_min: number; end_min: number; capacity: number; enrolled: number;
  room_no: string; building_code: string; building_ar: string; name_ar: string; name_en: string; credits: number; prereqs: string[];
}

export interface Prefs { noBefore?: number; noAfter?: number; freeDays?: string[]; }

export interface Problem { course: string; ar: string; en: string; kind: "full" | "prereq" | "notOffered" | "conflict" | "prefs"; sections?: number[] }

export async function loadSections(codes: string[]): Promise<Section[]> {
  return q<Section>(
    `select s.id, s.course_code, s.section_no, s.instructor, s.days, s.start_min, s.end_min, s.capacity, s.enrolled,
            r.room_no, b.code as building_code, b.name_ar as building_ar, c.name_ar, c.name_en, c.credits, c.prereqs
     from sections s join courses c on c.code=s.course_code
     left join rooms r on r.id=s.room_id left join buildings b on b.id=r.building_id
     where s.term=$1 and s.course_code = any($2) order by s.course_code, s.section_no`,
    [NEXT_TERM, codes]
  );
}

const overlaps = (a: Section, b: Section) =>
  a.days.some((d) => b.days.includes(d)) && a.start_min < b.end_min && b.start_min < a.end_min;

export async function buildSchedules(studentId: number, rawCodes: string[], prefs: Prefs = {}) {
  const codes = [...new Set(rawCodes.map((c) => c.toUpperCase().replace(/\s+/g, "")))];
  const all = await loadSections(codes);
  const tr = await getTranscript(studentId);
  const passed = new Set(tr.filter((t) => t.status === "completed").map((t) => t.course_code));
  const inProg = new Set(tr.filter((t) => t.status === "in_progress").map((t) => t.course_code));
  const problems: Problem[] = [];
  const warnings: { ar: string; en: string }[] = [];
  const groups: Section[][] = [];

  for (const code of codes) {
    const secs = all.filter((s) => s.course_code === code);
    if (!secs.length) {
      problems.push({ course: code, kind: "notOffered", ar: `المقرر ${code} غير مطروح في الفصل القادم`, en: `${code} is not offered next term` });
      continue;
    }
    const pre = secs[0].prereqs || [];
    const missing = pre.filter((p) => !passed.has(p) && !inProg.has(p));
    if (missing.length) {
      problems.push({ course: code, kind: "prereq", ar: `لم تستوفِ المتطلب السابق لـ ${code}: ${missing.join("، ")}`, en: `Missing prerequisite for ${code}: ${missing.join(", ")}` });
      continue;
    }
    const cond = pre.filter((p) => inProg.has(p));
    if (cond.length) warnings.push({ ar: `تسجيل ${code} مشروط بنجاحك هذا الفصل في ${cond.join("، ")}`, en: `${code} requires passing ${cond.join(", ")} this term` });
    const open = secs.filter((s) => s.enrolled < s.capacity);
    if (!open.length) {
      problems.push({ course: code, kind: "full", ar: `جميع شعب ${code} ممتلئة — فعّل تنبيه توفر مقعد`, en: `All ${code} sections are full — turn on a seat alert`, sections: secs.map((s) => s.id) });
      continue;
    }
    const fit = open.filter(
      (s) =>
        (prefs.noBefore == null || s.start_min >= prefs.noBefore) &&
        (prefs.noAfter == null || s.end_min <= prefs.noAfter) &&
        !(prefs.freeDays || []).some((d) => s.days.includes(d))
    );
    if (!fit.length) {
      problems.push({ course: code, kind: "prefs", ar: `لا توجد شعبة لـ ${code} تناسب تفضيلاتك؛ جرّب تخفيفها`, en: `No ${code} section matches your preferences; try relaxing them` });
      continue;
    }
    groups.push(fit);
  }

  const results: { sections: Section[]; score: number; days: number; gaps: number; notes: { ar: string; en: string }[] }[] = [];
  const pick: Section[] = [];
  let explored = 0;
  const dfs = (i: number) => {
    if (explored++ > 20000) return;
    if (i === groups.length) {
      results.push(evaluate([...pick]));
      return;
    }
    for (const s of groups[i]) {
      if (pick.some((p) => overlaps(p, s))) continue;
      pick.push(s);
      dfs(i + 1);
      pick.pop();
    }
  };
  if (groups.length) dfs(0);

  if (groups.length && !results.length) {
    problems.push({
      course: groups.map((g) => g[0].course_code).join(" + "),
      kind: "conflict",
      ar: "كل تركيبات الشعب المتاحة متعارضة زمنيًا؛ نقترح تأجيل أحد المقررات أو اختيار شعبة ممتلئة مع تنبيه المقعد",
      en: "Every combination of open sections conflicts; consider postponing one course or waiting for a seat",
    });
  }
  results.sort((a, b) => a.score - b.score);
  const seen = new Set<string>();
  const top = results.filter((r) => {
    const k = r.sections.map((s) => s.id).sort().join("-");
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  }).slice(0, 3);
  return { options: top, problems, warnings, totalCombinations: results.length };
}

function evaluate(secs: Section[]) {
  const notes: { ar: string; en: string }[] = [];
  const byDay: Record<string, Section[]> = {};
  for (const s of secs) for (const d of s.days) (byDay[d] ||= []).push(s);
  let gaps = 0;
  let walkPenalty = 0;
  for (const [day, list] of Object.entries(byDay)) {
    list.sort((a, b) => a.start_min - b.start_min);
    for (let i = 1; i < list.length; i++) {
      const gap = list[i].start_min - list[i - 1].end_min;
      gaps += Math.max(0, gap);
      const walk = walkMinutes(list[i - 1].building_code, list[i].building_code);
      if (walk > 0 && gap < walk + 5) {
        walkPenalty += 60;
        notes.push({
          ar: `يوم ${day}: ${gap} دقيقة فقط للانتقال من ${list[i - 1].building_code} إلى ${list[i].building_code} (المشي ≈ ${walk} د)`,
          en: `${day}: only ${gap} min to walk from ${list[i - 1].building_code} to ${list[i].building_code} (≈ ${walk} min)`,
        });
      }
    }
  }
  const days = Object.keys(byDay).length;
  const nearlyFull = secs.filter((s) => s.capacity - s.enrolled <= 2);
  for (const s of nearlyFull)
    notes.push({ ar: `شعبة ${s.course_code}-${s.section_no} بقي فيها ${s.capacity - s.enrolled} مقعد فقط`, en: `${s.course_code}-${s.section_no} has only ${s.capacity - s.enrolled} seat(s) left` });
  const score = days * 90 + gaps + walkPenalty + nearlyFull.length * 20;
  return { sections: secs, score, days, gaps, notes };
}

export function toIcs(secs: Section[]): string {
  // Weekly events starting the first week of the next term (demo date)
  const base = new Date("2027-01-10T00:00:00+03:00"); // Sunday
  const idx: Record<string, number> = { SUN: 0, MON: 1, TUE: 2, WED: 3, THU: 4 };
  const fmt = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Murshid//Schedule//AR"];
  for (const s of secs)
    for (const d of s.days) {
      const start = new Date(base.getTime() + idx[d] * 864e5 + s.start_min * 6e4);
      const end = new Date(base.getTime() + idx[d] * 864e5 + s.end_min * 6e4);
      lines.push(
        "BEGIN:VEVENT",
        `UID:${s.id}-${d}@murshid`,
        `DTSTART:${fmt(start)}`,
        `DTEND:${fmt(end)}`,
        "RRULE:FREQ=WEEKLY;COUNT=15",
        `SUMMARY:${s.course_code} ${s.name_en}`,
        `LOCATION:${s.building_code}-${s.room_no}`,
        "END:VEVENT"
      );
    }
  lines.push("END:VCALENDAR");
  return lines.join("\r\n");
}
