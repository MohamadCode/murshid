// Unified student assistant ("مُرشد"): Claude + tool use. Each tool is a deterministic function
// backed by the database, so answers are grounded in real university data.
import type Anthropic from "@anthropic-ai/sdk";
import { q, one } from "./db";
import { aiEnabled, claude, MODEL, NO_KEY_AR, NO_KEY_EN } from "./claude";
import { computeRisk, getStudent, graduationPlan, recommendCourses, whatIf, GRADE_POINTS, type Student } from "./academics";
import { buildSchedules } from "./scheduler";
import { findLocations, searchBooks, searchMaterials, detectCrisis, crisisMessage, detectDistress } from "./services";
import { matchedOpportunities, matchedScholarships, careerReadiness, studyPartners, tutorsFor } from "./matching";
import { shortestPath } from "./campus";
import { notify, notifyRole } from "./notify";
import { DAY_AR, minToTime } from "./text";
import { NEXT_TERM } from "./seed";

export interface ChatTurn { role: "user" | "assistant"; content: string }
export interface Card { type: string; data: any }

const TOOLS: Anthropic.Tool[] = [
  { name: "get_student_profile", description: "Student profile: major, level, GPA, credits, skills, career goal, current courses.", input_schema: { type: "object", properties: {} } },
  { name: "recommend_courses", description: "Recommend courses for next term with reasons, respecting prerequisites and risk-based credit limits.", input_schema: { type: "object", properties: {} } },
  { name: "academic_risk_and_plan", description: "Academic risk score (early warning) with factors, and a term-by-term graduation plan.", input_schema: { type: "object", properties: {} } },
  {
    name: "gpa_what_if", description: "What-if GPA calculator. planned = list of {credits, grade} where grade is A+,A,B+,B,C+,C,D+,D,F. target_gpa optional.",
    input_schema: { type: "object", properties: { target_gpa: { type: "number" }, planned: { type: "array", items: { type: "object", properties: { credits: { type: "number" }, grade: { type: "string" } }, required: ["credits"] } } } },
  },
  {
    name: "build_schedule", description: "Build conflict-free timetables for next term from course codes (e.g. CS230). Preferences: no_before like '09:00', no_after like '15:00', free_days subset of SUN,MON,TUE,WED,THU.",
    input_schema: { type: "object", properties: { courses: { type: "array", items: { type: "string" } }, no_before: { type: "string" }, no_after: { type: "string" }, free_days: { type: "array", items: { type: "string" } } }, required: ["courses"] },
  },
  {
    name: "find_campus_location", description: "Find a building, classroom, lab or administrative office on campus by name or number, with walking directions from an optional starting building code.",
    input_schema: { type: "object", properties: { query: { type: "string" }, from_building: { type: "string" }, accessible_route: { type: "boolean" } }, required: ["query"] },
  },
  { name: "search_library", description: "Semantic-ish search of the digital library catalog.", input_schema: { type: "object", properties: { query: { type: "string" } }, required: ["query"] } },
  { name: "reserve_book", description: "ACTION: reserve a library book for the student (or join waitlist). Only call after the student confirms.", input_schema: { type: "object", properties: { book_id: { type: "number" } }, required: ["book_id"] } },
  { name: "match_scholarships", description: "Scholarships and financial aid with the student's eligibility (eligible / partial / ineligible) and missing requirements.", input_schema: { type: "object", properties: {} } },
  {
    name: "match_opportunities", description: "Co-op, summer training, courses, competitions, hackathons, workshops and volunteering matched to the student with a match score and missing skills.",
    input_schema: { type: "object", properties: { kinds: { type: "array", items: { type: "string", enum: ["coop", "summer", "course", "competition", "hackathon", "workshop", "volunteer", "job"] } } } },
  },
  { name: "career_roadmap", description: "Career readiness percent, skill gaps, recommended electives, certifications and projects for the student's career goal.", input_schema: { type: "object", properties: {} } },
  {
    name: "search_course_materials", description: "Search the official course materials (textbooks/slides uploaded by the university) and return relevant pages with page numbers.",
    input_schema: { type: "object", properties: { query: { type: "string", description: "Search keywords in the language of the material (usually English technical terms)" }, course_code: { type: "string" } }, required: ["query"] },
  },
  {
    name: "book_appointment", description: "ACTION: request an appointment with the academic advisor, counseling center or health center. Only call after the student agrees.",
    input_schema: { type: "object", properties: { kind: { type: "string", enum: ["advising", "counseling", "health"] }, preferred_time: { type: "string" }, note: { type: "string" } }, required: ["kind"] },
  },
  { name: "deadlines_and_events", description: "Upcoming academic deadlines and campus events.", input_schema: { type: "object", properties: {} } },
  { name: "find_study_partners", description: "Suggest compatible study partners and peer tutors for a course.", input_schema: { type: "object", properties: { course_code: { type: "string" } }, required: ["course_code"] } },
  {
    name: "request_accommodation", description: "ACTION: submit an accessibility accommodation request (extra exam time, accessible classroom, note-taker, assistive technology...). Only after the student confirms.",
    input_schema: { type: "object", properties: { kind: { type: "string" }, details: { type: "string" } }, required: ["kind", "details"] },
  },
];

function parseTime(t?: string) {
  if (!t) return undefined;
  const m = t.match(/(\d{1,2})(?::(\d{2}))?/);
  return m ? Number(m[1]) * 60 + Number(m[2] || 0) : undefined;
}

async function runTool(name: string, input: any, s: Student, cards: Card[]): Promise<unknown> {
  switch (name) {
    case "get_student_profile": {
      const cur = await q("select e.course_code, c.name_en from enrollments e join courses c on c.code=e.course_code where e.student_id=$1 and e.status='in_progress'", [s.user_id]);
      return { name: s.name_ar, major: s.major_en, level: s.level, gpa: s.gpa, credits_done: s.credits_done, skills: s.skills, career_goal: s.career_goal, current_courses: cur };
    }
    case "recommend_courses": {
      const r = await recommendCourses(s);
      cards.push({ type: "courses", data: r });
      return r;
    }
    case "academic_risk_and_plan": {
      const risk = await computeRisk(s);
      const plan = await graduationPlan(s);
      cards.push({ type: "risk", data: risk });
      return { risk, plan };
    }
    case "gpa_what_if": {
      const planned = (input.planned || []).map((p: any) => ({ credits: Number(p.credits) || 3, points: GRADE_POINTS[String(p.grade || "B").toUpperCase()] ?? 3 }));
      if (!planned.length) planned.push({ credits: 15, points: 3 });
      return whatIf(s.gpa, s.credits_done, planned, input.target_gpa);
    }
    case "build_schedule": {
      const r = await buildSchedules(s.user_id, input.courses || [], {
        noBefore: parseTime(input.no_before), noAfter: parseTime(input.no_after), freeDays: input.free_days,
      });
      cards.push({ type: "schedule", data: r });
      return {
        options: r.options.map((o, i) => ({
          option: i + 1, days_on_campus: o.days, gap_minutes: o.gaps, notes: o.notes.map((n) => n.en),
          sections: o.sections.map((x) => ({ course: x.course_code, section: x.section_no, days: x.days.join("/"), time: `${minToTime(x.start_min)}-${minToTime(x.end_min)}`, room: `${x.building_code}-${x.room_no}`, instructor: x.instructor, seats_left: x.capacity - x.enrolled })),
        })),
        problems: r.problems.map((p) => p.en), warnings: r.warnings.map((w) => w.en),
      };
    }
    case "find_campus_location": {
      const hits = await findLocations(input.query, 5);
      const top = hits[0];
      let route = null;
      if (top && input.from_building) route = shortestPath(String(input.from_building).toUpperCase(), top.building_code || top.code, !!input.accessible_route);
      cards.push({ type: "location", data: { hits, route } });
      return { results: hits.map((h) => ({ type: h.type, building: h.building_code || h.code, name: h.name_ar, name_en: h.name_en, room: h.room_no, floor: h.floor, elevator: h.has_elevator, ramp: h.has_ramp, hours: h.hours })), route: route && { meters: route.meters, minutes: route.minutes } };
    }
    case "search_library": {
      const books = await searchBooks(input.query, [], 6);
      cards.push({ type: "books", data: books });
      return books.map((b) => ({ id: b.id, title: b.title, author: b.author, available: b.available, copies: b.copies, courses: b.course_codes, summary: b.summary }));
    }
    case "reserve_book": {
      const b = await one<any>("select * from books where id=$1", [input.book_id]);
      if (!b) return { error: "book not found" };
      const status = b.available > 0 ? "reserved" : "waitlist";
      await q("insert into loans (book_id, student_id, status, due_at) values ($1,$2,$3, now() + interval '3 days')", [b.id, s.user_id, status]);
      if (status === "reserved") await q("update books set available = available - 1 where id=$1", [b.id]);
      await notify(s.user_id, status === "reserved" ? `تم حجز: ${b.title}` : `أُضفت لقائمة الانتظار: ${b.title}`, "استلم الكتاب من مكتب خدمات المكتبة A2-201 خلال ٣ أيام", "/library");
      return { status, title: b.title, pickup: "A2-201 within 3 days" };
    }
    case "match_scholarships": {
      const list = await matchedScholarships(s);
      cards.push({ type: "scholarships", data: list.slice(0, 5) });
      return list.map((x) => ({ name: x.name_en, amount: x.amount, deadline: x.deadline, status: x.elig.status, missing: x.elig.missing.map((m) => m.en), documents: x.documents }));
    }
    case "match_opportunities": {
      const list = await matchedOpportunities(s, input.kinds?.length ? input.kinds : undefined);
      cards.push({ type: "opportunities", data: list.slice(0, 5) });
      return list.slice(0, 8).map((o) => ({ id: o.id, title: o.title, company: o.company_name, kind: o.kind, city: o.city, deadline: o.deadline, match: o.match.score, missing_skills: o.match.missing }));
    }
    case "career_roadmap": {
      const apps = await one<{ n: number }>("select count(*)::int as n from applications where student_id=$1", [s.user_id]);
      const cv = await one("select 1 from cvs where student_id=$1", [s.user_id]);
      const r = careerReadiness(s, { applications: apps?.n || 0, events: 0, hasCv: !!cv });
      cards.push({ type: "career", data: r });
      return r;
    }
    case "search_course_materials": {
      let hits = await searchMaterials(input.query, input.course_code || null, 6);
      if (!hits.length && input.course_code) hits = await searchMaterials(input.query, null, 6);
      return hits.length
        ? hits.map((h) => ({ source: `${h.title} (${h.course_code}) — page ${h.page_no}`, text: h.content.slice(0, 1800) }))
        : { result: "No matching pages in uploaded course materials." };
    }
    case "book_appointment": {
      const kind = input.kind as string;
      const staff = kind === "advising" ? s.advisor_id : (await one<{ id: number }>(`select id from users where role='counselor' and email ${kind === "health" ? "like 'clinic%'" : "like 'counselor%'"}`))?.id;
      const when = new Date(Date.now() + 2 * 864e5);
      when.setHours(10, 0, 0, 0);
      await q("insert into appointments (student_id, staff_id, kind, starts_at, status, notes) values ($1,$2,$3,$4,'requested',$5)", [s.user_id, staff, kind, when.toISOString(), `${input.preferred_time || ""} ${input.note || ""}`.trim()]);
      if (staff) await notify(staff, `طلب موعد جديد من ${s.name_ar}`, input.note || "", kind === "advising" ? "/advisor" : "/health");
      await notify(s.user_id, "تم إرسال طلب الموعد", `سيتم تأكيده قريبًا — المقترح: ${when.toLocaleString("ar-SA")}`, kind === "advising" ? "/advising" : "/wellbeing");
      return { status: "requested", proposed_time: when.toISOString(), location: kind === "advising" ? "A1-310" : kind === "health" ? "A2-130" : "A2-140" };
    }
    case "deadlines_and_events": {
      const dl = await q("select title_ar, title_en, date::text, kind from deadlines where date >= current_date order by date limit 6");
      const ev = await q("select title_ar, title_en, club, starts_at, location from events where starts_at >= now() order by starts_at limit 6");
      return { deadlines: dl, events: ev };
    }
    case "find_study_partners": {
      const code = String(input.course_code).toUpperCase();
      const partners = (await studyPartners(s, code)).slice(0, 5);
      const tutors = await tutorsFor(code, s.user_id);
      cards.push({ type: "partners", data: { code, partners, tutors } });
      return { partners: partners.map((p) => ({ name: p.name_ar, common_free_slots: p.common, score: p.score })), tutors: tutors.map((t) => ({ name: t.name_ar, grade: t.grade })) };
    }
    case "request_accommodation": {
      await q("insert into accommodation_requests (student_id, kind, details) values ($1,$2,$3)", [s.user_id, input.kind, input.details]);
      await notifyRole("disability", `طلب تسهيلات جديد: ${input.kind}`, s.name_ar, "/accessibility/admin");
      return { status: "submitted", office: "Disability Services Center (A2-150)" };
    }
  }
  return { error: "unknown tool" };
}

function systemPrompt(s: Student, lang: string) {
  const today = new Date().toISOString().slice(0, 10);
  return `You are "Murshid" (مُرشد), the unified student assistant of the university, serving student ${s.name_ar} / ${s.name_en}.
Today is ${today}. Student: major ${s.major_en} (${s.major_code}), level ${s.level}, GPA ${s.gpa}, career goal ${s.career_goal || "not set"}.

You help across the student journey: academic advising, course recommendations, early-warning risk, graduation plans, timetable building,
campus navigation, digital library, scholarships and financial aid, career readiness, co-op/summer training, CV help, study partners,
accessibility accommodations, and wellbeing support.

Rules:
- ALWAYS use the tools to get facts (courses, sections, rooms, books, scholarships, opportunities). Never invent sections, rooms, dates or numbers.
- For course-content questions call search_course_materials and cite sources as (المصدر: اسم الملف – صفحة N). If nothing is found, say so and give a general explanation labelled as general knowledge.
- Tools marked ACTION change data: describe what you will do and only call them after the student clearly agrees (e.g. "نعم", "احجز").
- Wellbeing: you are supportive, not a therapist. Never diagnose. If the student seems stressed, offer practical tips and offer to book a counseling appointment.
- Academic integrity: explain and guide; do not write graded assignments for the student.
- Be concise and structured (short headings, bullet points, tables for schedules). Use course codes.
- ${lang === "en" ? "Reply in English." : "أجب بالعربية بأسلوب واضح وودود، واكتب رموز المقررات والمصطلحات التقنية بالإنجليزية."}`;
}

const DEADLINE_MS = Number(process.env.ASSISTANT_DEADLINE_MS || 25_000); // stay well inside the hosting limit
const CALL_TIMEOUT_MS = 15_000; // a single Claude round must never hang the request

export type ChatEvent =
  | { type: "thinking" }
  | { type: "tool"; name: string }
  | { type: "note"; text: string };

export async function chat(
  userId: number,
  history: ChatTurn[],
  lang: string,
  onEvent: (e: ChatEvent) => void = () => {}
): Promise<{ reply: string; cards: Card[]; tools: string[] }> {
  const started = Date.now();
  const s = await getStudent(userId);
  if (!s) return { reply: lang === "en" ? "This assistant is for student accounts." : "هذا المساعد مخصص لحسابات الطلاب.", cards: [], tools: [] };
  const last = history[history.length - 1]?.content || "";
  const cards: Card[] = [];
  const tools: string[] = [];

  // Deterministic crisis protocol (never left to the model)
  if (detectCrisis(last)) {
    await q("insert into wellbeing_alerts (student_id, level, source, reason, shared) values ($1, 3, 'chat', $2, true)", [userId, "رصد عبارات خطر في محادثة المساعد"]);
    await notifyRole("counselor", " تنبيه عاجل: طالب يحتاج تواصلًا فوريًا", s.name_ar, "/health");
    cards.push({ type: "crisis", data: {} });
    return { reply: crisisMessage(lang), cards, tools: ["crisis_protocol"] };
  }
  if (detectDistress(last) && s.consent_wellbeing) {
    await q("insert into wellbeing_alerts (student_id, level, source, reason, shared) values ($1, 1, 'chat', 'مؤشرات ضغط في المحادثة', true)", [userId]);
  }

  if (!aiEnabled()) return fallback(last, s, lang, cards);

  try {
    const messages: Anthropic.MessageParam[] = history.slice(-12).map((m) => ({ role: m.role, content: m.content }));
    for (let step = 0; step < 3; step++) {
      if (Date.now() - started > DEADLINE_MS) {
        const partial = await fallback(last, s, lang, cards, false);
        return {
          reply:
            (lang === "en" ? " The full analysis took too long, so here is a quick result.\n\n" : " استغرق التحليل الكامل وقتًا طويلًا، وهذه نتيجة سريعة.\n\n") + partial.reply,
          cards,
          tools: [...tools, ...partial.tools],
        };
      }
      onEvent({ type: "thinking" });
      const res = await claude().messages.create(
        {
          model: MODEL,
          max_tokens: 1200,
          system: [{ type: "text", text: systemPrompt(s, lang), cache_control: { type: "ephemeral" } }],
          tools: TOOLS,
          messages,
        },
        { timeout: CALL_TIMEOUT_MS, maxRetries: 1 }
      );
      const text = res.content.map((b) => (b.type === "text" ? b.text : "")).join("").trim();
      const calls = res.content.filter((b): b is Anthropic.ToolUseBlock => b.type === "tool_use");
      if (!calls.length) {
        return { reply: text || (lang === "en" ? "I'm not sure how to help with that yet." : "لم أفهم الطلب تمامًا، جرّب صياغة أخرى."), cards, tools };
      }
      messages.push({ role: "assistant", content: res.content });
      const results: Anthropic.ToolResultBlockParam[] = [];
      for (const b of calls) {
        tools.push(b.name);
        onEvent({ type: "tool", name: b.name });
        let out: unknown;
        try {
          out = await runTool(b.name, b.input, s, cards);
        } catch (e) {
          out = { error: (e as Error).message };
        }
        results.push({ type: "tool_result", tool_use_id: b.id, content: JSON.stringify(out ?? null).slice(0, 12000) });
      }
      messages.push({ role: "user", content: results });
    }
    // Ran out of rounds: answer from what the tools already produced.
    const wrapUp = await fallback(last, s, lang, cards, false);
    return { reply: wrapUp.reply, cards, tools: [...tools, ...wrapUp.tools] };
  } catch (e) {
    // Claude unreachable / rate-limited / bad key: never fail the page — use the offline router.
    const msg = ((e as Error)?.message || "unknown error").replace(/[_*`]/g, " ").replace(/\s+/g, " ");
    console.error("[assistant] claude failed:", msg);
    onEvent({ type: "note", text: msg });
    const f = await fallback(last, s, lang, cards, false);
    const head =
      lang === "en"
        ? ` Claude is unavailable right now, so this answer comes from the built-in engine.\n\n`
        : ` تعذّر الوصول إلى Claude حاليًا، لذلك هذه الإجابة من المحرك المدمج للنظام.\n\n`;
    return { reply: head + f.reply, cards, tools: [...tools, ...f.tools] };
  }
}

/** Next term's recommended courses that have sections, in priority order, within the student's credit limit. */
async function recommendedOfferedCodes(s: Student): Promise<string[]> {
  const rec = await recommendCourses(s);
  const offered = new Set((await q<{ code: string }>("select distinct course_code as code from sections where term=$1", [NEXT_TERM])).map((o) => o.code));
  const out: string[] = [];
  let credits = 0;
  for (const r of rec.list) {
    if (!offered.has(r.code) || credits + r.credits > rec.maxCredits) continue;
    out.push(r.code);
    credits += r.credits;
  }
  return out;
}

/** Keyword router used when no API key is configured (keeps the demo working offline). */
async function fallback(text: string, s: Student, lang: string, cards: Card[], noKeyNote = true) {
  const t = text.toLowerCase();
  const ar = lang !== "en";
  const tools: string[] = [];
  const codes = [...new Set((text.toUpperCase().match(/[A-Z]{2,4}\s?\d{3}/g) || []).map((c) => c.replace(/\s/g, "")))];
  const run = async (name: string, input: any = {}) => { tools.push(name); return runTool(name, input, s, cards); };
  let reply = "";
  const wantsSchedule = /جدول|تعارض|شعب|schedule|timetable/.test(t);
  // No course codes in the request: plan the student's own recommended courses, never a fixed list.
  const scheduleCodes = wantsSchedule && !codes.length ? await recommendedOfferedCodes(s) : codes;
  if (wantsSchedule && scheduleCodes.length) {
    const r: any = await run("build_schedule", { courses: scheduleCodes, free_days: /خميس|thu/.test(t) ? ["THU"] : undefined });
    reply = ar ? `وجدت ${r.options.length} جدول/جداول بدون تعارض للمواد: ${scheduleCodes.join("، ")}.` : `Found ${r.options.length} conflict-free option(s) for ${scheduleCodes.join(", ")}.`;
  } else if (wantsSchedule && !codes.length) {
    await run("recommend_courses");
    reply = ar
      ? "لا توجد شعب مطروحة الفصل القادم لأي من المقررات المقترحة لك، لذلك لا يمكن بناء جدول الآن. هذه مقرراتك المقترحة:"
      : "None of your recommended courses has sections next term, so I can't build a timetable yet. Here are your recommended courses:";
  } else if (/وين|أين|اين|مبنى|قاعة|مكتب|where|building|room|office/.test(t)) {
    const r: any = await run("find_campus_location", { query: text });
    const h = r.results[0];
    reply = h ? (ar ? ` ${h.name} — مبنى ${h.building}${h.floor ? `، الدور ${h.floor}` : ""}. افتح الخريطة لرؤية المسار.` : ` ${h.name_en} — building ${h.building}${h.floor ? `, floor ${h.floor}` : ""}.`) : ar ? "لم أجد الموقع، جرّب كتابة رقم المبنى والقاعة." : "Location not found.";
  } else if (/كتاب|كتب|مرجع|مكتبة|book|library/.test(t)) {
    await run("search_library", { query: text });
    reply = ar ? "هذه أنسب الكتب في المكتبة الرقمية:" : "Best matches from the library:";
  } else if (/منح|منحة|مكافأة|مساعدة مالية|قرض|scholar|financial/.test(t)) {
    await run("match_scholarships");
    reply = ar ? "هذه المنح والمساعدات مرتبة حسب أهليتك:" : "Scholarships sorted by your eligibility:";
  } else if (/تدريب|تعاوني|صيفي|فرص|فرصة|intern|co-?op|training/.test(t)) {
    await run("match_opportunities");
    reply = ar ? "هذه الفرص الأعلى تطابقًا مع ملفك:" : "Top matching opportunities:";
  } else if (/مهني|وظيف|career|job|مهارات/.test(t)) {
    await run("career_roadmap");
    reply = ar ? "هذه جاهزيتك المهنية والفجوات في المهارات:" : "Your career readiness and skill gaps:";
  } else if (/تعثر|خطر|إنذار|انذار|تخرج|خطة|risk|plan|graduat/.test(t)) {
    await run("academic_risk_and_plan");
    reply = ar ? "هذا مؤشر الخطر الأكاديمي وأسبابه:" : "Your academic risk indicator:";
  } else if (/أسجل|اسجل|مواد|مقرر|توصي|recommend|courses/.test(t)) {
    await run("recommend_courses");
    reply = ar ? "هذه المقررات المقترحة للفصل القادم:" : "Recommended courses for next term:";
  } else if (/زميل|مذاكرة|مجموعة|study group|partner/.test(t) && codes[0]) {
    await run("find_study_partners", { course_code: codes[0] });
    reply = ar ? `هؤلاء زملاء مناسبون للمذاكرة في ${codes[0]}:` : `Study partners for ${codes[0]}:`;
  } else if (detectDistress(text)) {
    reply = ar
      ? "يبدو أنك تمر بضغط، وهذا طبيعي خاصة وقت الاختبارات. جرّب تمرين التنفس (٤ ثوانٍ شهيق، ٤ حبس، ٦ زفير) وقسّم المذاكرة إلى جلسات ٢٥ دقيقة. هل تحب أن أحجز لك موعدًا مع مركز الإرشاد النفسي؟ يمكنك أيضًا فتح صفحة «العافية»."
      : "It sounds like you're under pressure. Try box breathing and 25-minute study blocks. Would you like me to book a counseling appointment?";
    cards.push({ type: "wellbeing", data: {} });
  } else {
    reply = ar
      ? "أستطيع مساعدتك في: اقتراح المقررات، بناء جدول بدون تعارض (اكتب رموز المواد)، مواقع المباني والقاعات، الكتب، المنح، فرص التدريب، الجاهزية المهنية، مجموعات المذاكرة، والدعم النفسي."
      : "I can help with courses, conflict-free schedules, campus locations, books, scholarships, internships, career readiness, study groups and wellbeing.";
  }
  return { reply: noKeyNote ? `${reply}\n\n${ar ? NO_KEY_AR : NO_KEY_EN}` : reply, cards, tools };
}

export { DAY_AR };
