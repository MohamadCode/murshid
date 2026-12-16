// Library, campus-location search, wellbeing and course-material retrieval.
import { q } from "./db";
import { keywords, normalize, tsQuery } from "./text";
import { CURRENT_TERM } from "./seed";

// ---------------- Library ----------------
export interface Book {
  id: number; title: string; author: string; year: number; category: string; language: string; copies: number; available: number;
  summary: string; keywords: string[]; course_codes: string[]; url: string | null; score?: number;
}

export async function searchBooks(query: string, extraTerms: string[] = [], limit = 12): Promise<Book[]> {
  const words = [...keywords(query), ...extraTerms.flatMap((t) => keywords(t))];
  if (!words.length) return q<Book>("select * from books order by created_at desc limit $1", [limit]);
  const tsq = tsQuery(words);
  const like = `%${normalize(query)}%`;
  return q<Book>(
    `select *, ts_rank(to_tsvector('simple', coalesce(search_text,'')), to_tsquery('simple', $1)) +
            (case when search_text like $2 then 1 else 0 end) as score
     from books
     where to_tsvector('simple', coalesce(search_text,'')) @@ to_tsquery('simple', $1) or search_text like $2
     order by score desc limit $3`,
    [tsq, like, limit]
  );
}

export async function recommendBooks(studentId: number, careerSkills: string[] = []) {
  const courses = await q<{ course_code: string }>(
    "select course_code from enrollments where student_id=$1 and status in ('in_progress','failed')",
    [studentId]
  );
  const codes = courses.map((c) => c.course_code);
  const byCourse = await q<Book>("select * from books where course_codes && $1::text[] order by available desc limit 8", [codes]);
  const bySkill = careerSkills.length ? await searchBooks(careerSkills.join(" "), [], 6) : [];
  const seen = new Set<number>();
  return [...byCourse, ...bySkill].filter((b) => (seen.has(b.id) ? false : (seen.add(b.id), true))).slice(0, 8);
}

/** Demand forecast: recent loans + enrolled students in linked courses + exam proximity. */
export async function demandForecast() {
  const rows = await q<any>(
    `select b.id, b.title, b.copies, b.available, b.course_codes,
       (select count(*)::int from loans l where l.book_id=b.id and l.created_at > now() - interval '30 days') as loans30,
       (select count(*)::int from loans l where l.book_id=b.id) as loans_total,
       (select count(*)::int from enrollments e where e.course_code = any(b.course_codes) and e.term=$1 and e.status='in_progress') as enrolled,
       (select count(*)::int from loans l where l.book_id=b.id and l.status='waitlist') as waitlist
     from books b`,
    [CURRENT_TERM]
  );
  const exam = await q<{ days: number }>("select (date - current_date)::int as days from deadlines where kind='exam' and date >= current_date order by date limit 1");
  const daysToExam = exam[0]?.days ?? 60;
  const factor = daysToExam <= 45 ? 1.4 : 1.0;
  return rows
    .map((r) => {
      const predicted = Math.round((r.loans30 * 0.8 + r.enrolled * 0.35 + r.waitlist) * factor);
      return { ...r, predicted, shortage: Math.max(0, predicted - r.copies), daysToExam };
    })
    .sort((a, b) => b.shortage - a.shortage || b.predicted - a.predicted);
}

// ---------------- Campus locations ----------------
export async function findLocations(query: string, limit = 8) {
  const raw = query.trim();
  const words = keywords(raw);
  const num = raw.match(/\d+/g) || [];
  const rows = await q<any>(
    `select r.id, r.room_no, r.name_ar, r.name_en, r.kind, r.floor, r.capacity, r.occupancy,
            b.code as building_code, b.name_ar as building_ar, b.name_en as building_en, b.has_elevator, b.has_ramp, b.hours
     from rooms r join buildings b on b.id=r.building_id`
  );
  const buildings = await q<any>("select * from buildings");
  type Hit = { score: number; item: any };
  const hits: Hit[] = [];
  const nq = normalize(raw);
  for (const b of buildings) {
    let score = 0;
    const bn = normalize(`${b.name_ar} ${b.name_en} ${b.code} ${(b.facilities || []).join(" ")}`);
    const bnum = b.code.replace(/\D/g, "");
    if (num.some((n) => Number(n) === Number(bnum)) && /مبن|building|b\d|^\d+$/i.test(raw)) score += 5;
    for (const w of words) if (bn.includes(w)) score += 2;
    if (nq && bn.includes(nq)) score += 4;
    if (score > 0) hits.push({ score, item: { type: "building", ...b } });
  }
  for (const r of rows) {
    let score = 0;
    const rn = normalize(`${r.name_ar} ${r.name_en} ${r.room_no} ${r.building_ar} ${r.building_en} ${r.building_code}`);
    const bnum = r.building_code.replace(/\D/g, "");
    const hasB = num.some((n) => Number(n) === Number(bnum));
    const hasR = num.some((n) => n === r.room_no || Number(n) === Number(r.room_no));
    if (hasB && hasR) score += 10;
    else if (hasR && num.length === 1) score += 2;
    for (const w of words) if (rn.includes(w)) score += r.kind === "office" ? 3 : 1;
    if (nq.length > 3 && rn.includes(nq)) score += 5;
    if (score > 1) hits.push({ score, item: { type: "room", ...r } });
  }
  return hits.sort((a, b) => b.score - a.score).slice(0, limit).map((h) => h.item);
}

// ---------------- Wellbeing ----------------
const CRISIS = [
  "انتحار", "انتحر", "اقتل نفسي", "قتل نفسي", "انهي حياتي", "انهاء حياتي", "ما ابي اعيش", "ما ابغى اعيش", "لا اريد العيش", "اوذي نفسي", "ايذاء نفسي", "اذيت نفسي",
  "انهي كل شي", "انهاء كل شي", "اخلص من حياتي", "اتخلص من حياتي", "اخلص على نفسي", "اخلص من نفسي",
  "ابي اموت", "ابغى اموت", "اتمنى اموت", "ودي اموت", "نفسي اموت", "ليتني مت", "افضل لو مت", "احسن لي لو مت", "ما ابي اكمل حياتي",
  "suicide", "kill myself", "end my life", "end it all", "self harm", "self-harm", "hurt myself", "want to die", "better off dead", "no reason to live",
].map(normalize);

export function detectCrisis(text: string) {
  const n = normalize(text);
  return CRISIS.some((k) => n.includes(k));
}

const DISTRESS = ["مضغوط", "ضغط", "قلق", "توتر", "حزين", "تعبان", "ما انام", "ارق", "وحيد", "اكتئاب", "يأس", "stressed", "anxious", "depressed", "lonely", "cant sleep", "hopeless", "burnout"].map(normalize);
export function detectDistress(text: string) {
  const n = normalize(text);
  return DISTRESS.some((k) => n.includes(k));
}

export function crisisMessage(lang: string) {
  const line = process.env.CRISIS_LINE || "";
  return lang === "en"
    ? `I'm really glad you told me, and your safety matters most right now.\n\n**If you are in immediate danger, call emergency services (911 in Saudi Arabia) or go to the nearest emergency room.**\n\n- The university counseling center is available — I've alerted the counseling team so a specialist can reach out to you now.\n- The campus Health Center (Building A2) is open 24/7.\n${line ? `- Support line: ${line}\n` : ""}- Please stay near someone you trust.\n\nYou don't have to go through this alone.`
    : `أنا ممتن لأنك شاركتني، وسلامتك هي الأهم الآن.\n\n**إذا كنت في خطر مباشر، اتصل بالطوارئ (911) أو توجّه لأقرب قسم طوارئ.**\n\n- مركز الإرشاد النفسي بالجامعة متاح لك، وقد أرسلت تنبيهًا عاجلًا لفريق الإرشاد ليتواصل معك مختص الآن.\n- المركز الصحي في الجامعة (مبنى A2) يعمل على مدار الساعة.\n${line ? `- خط الدعم: ${line}\n` : ""}- ابقَ قريبًا من شخص تثق به.\n\nلست وحدك في هذا.`;
}

export async function wellbeingSignals(studentId: number) {
  const st = (await q<any>("select gpa::float as gpa, prev_gpa::float as prev_gpa, attendance_rate::float as att, warnings from students where user_id=$1", [studentId]))[0];
  const reasons: { ar: string; en: string }[] = [];
  let level = 0;
  if (st && st.prev_gpa && st.prev_gpa - st.gpa >= 0.3) { level = Math.max(level, 1); reasons.push({ ar: "هبوط في المعدل التراكمي", en: "GPA drop" }); }
  if (st && st.att < 0.8) { level = Math.max(level, 1); reasons.push({ ar: "انخفاض نسبة الحضور", en: "Low attendance" }); }
  if (st && st.gpa && st.gpa < 2.0) { level = Math.max(level, 2); reasons.push({ ar: "المعدل دون الحد الأدنى", en: "GPA below the minimum" }); }
  if (st && st.warnings >= 1) { level = Math.max(level, 1); reasons.push({ ar: "إنذار أكاديمي قائم", en: "Active academic warning" }); }
  const asked = await q<{ n: number }>(
    "select count(*)::int as n from wellbeing_alerts where student_id=$1 and created_at > now() - interval '30 days'",
    [studentId]
  );
  if ((asked[0]?.n ?? 0) > 0) { level = Math.max(level, 1); reasons.push({ ar: "طلب دعم خلال الشهر الماضي", en: "Support requested in the last month" }); }
  if (level >= 1 && reasons.length >= 3) level = 2;
  return { level, reasons };
}

// ---------------- Course materials (RAG) ----------------
export interface PageHit { material_id: number; title: string; course_code: string; page_no: number; content: string; score: number }

export async function searchMaterials(query: string, courseCode: string | null, limit = 8, extra: string[] = []): Promise<PageHit[]> {
  const words = [...new Set([...keywords(query), ...extra.flatMap((e) => keywords(e))])];
  if (!words.length) return [];
  const tsq = tsQuery(words);
  const params: unknown[] = [tsq, limit];
  let where = "to_tsvector('simple', coalesce(p.search_text,'')) @@ to_tsquery('simple', $1)";
  if (courseCode) {
    params.push(courseCode);
    where += " and p.course_code = $3";
  }
  return q<PageHit>(
    `select p.material_id, m.title, p.course_code, p.page_no, p.content,
            ts_rank_cd(to_tsvector('simple', coalesce(p.search_text,'')), to_tsquery('simple', $1)) as score
     from material_pages p join materials m on m.id = p.material_id
     where ${where}
     order by score desc limit $2`,
    params
  );
}

export async function listMaterials() {
  return q<any>("select id, course_code, title, filename, pages, status, created_at from materials order by course_code, title");
}
