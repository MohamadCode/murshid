// Demo data for a fictional university ("جامعة المستقبل" / Future University).
// Replace with your university's real data through the admin pages or SQL.
import bcrypt from "bcryptjs";
import { normalize } from "./text";

type D = { query: (sql: string, p?: unknown[]) => Promise<any[]>; exec: (sql: string) => Promise<void> };

import { PLAN, TOTAL_CREDITS } from "./curriculum";

export const CURRENT_TERM = "2026-FA";
export const NEXT_TERM = "2027-SP";
export const DEMO_PASSWORD = "demo1234";

/** حسابات العرض التي تُستخدم في العرض التقديمي أمام اللجنة. كلمة المرور لجميعها DEMO_PASSWORD. */
export const DEMO_ACCOUNTS = {
  struggling: "ali@murshid.edu",      // علي الوصيبعي — سنة ثالثة متعثر
  freshman: "mohammed.r@murshid.edu", // محمد الرزيحان — مستجد
  averageGrad: "mohammed.m@murshid.edu", // محمد منلا — خريج متوسط يبحث عن تدريب
  topGrad: "amjad@murshid.edu",       // أمجاد الزهراني — خريجة متفوقة
} as const;

function rng(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

async function ins(d: D, table: string, row: Record<string, unknown>, returning = "id") {
  const keys = Object.keys(row);
  const sql = `insert into ${table} (${keys.join(",")}) values (${keys.map((_, i) => `$${i + 1}`).join(",")}) returning ${returning}`;
  const r = await d.query(sql, keys.map((k) => row[k]));
  return r[0]?.[returning];
}

export async function seedDatabase(d: D) {
  const hash = bcrypt.hashSync(DEMO_PASSWORD, 8);
  const user = (email: string, name_ar: string, name_en: string, role: string) =>
    ins(d, "users", { email, password_hash: hash, name_ar, name_en, role });

  // ---------- Staff ----------
  const advisor = await user("advisor@murshid.edu", "د. خالد", "Dr. Khalid", "advisor");
  const counselor = await user("counselor@murshid.edu", "أ. نورة (الإرشاد النفسي)", "Noura (Counseling)", "counselor");
  await user("clinic@murshid.edu", "د. ريم (المركز الصحي)", "Dr. Reem (Health Center)", "counselor");
  const FACULTY: [string, string, string][] = [
    ["faculty@murshid.edu", "د. عبير", "Dr. Abeer"],
    ["faculty2@murshid.edu", "د. لمى", "Dr. Lama"],
    ["faculty3@murshid.edu", "د. هند", "Dr. Hind"],
    ["faculty4@murshid.edu", "د. فاطمة", "Dr. Fatimah"]];
  const facultyId: Record<string, number> = {};
  for (const [email, ar, en] of FACULTY) facultyId[ar] = await user(email, ar, en, "faculty");
  const librarian = await user("library@murshid.edu", "أ. فهد (المكتبة)", "Fahad (Library)", "librarian");
  await user("security@murshid.edu", "مركز الأمن والسلامة", "Campus Security Center", "security");
  const company = await user("company@horizon.example", "شركة الأفق للتقنية (افتراضية)", "Horizon Tech (fictional)", "company");
  await user("access@murshid.edu", "مركز خدمات ذوي الإعاقة", "Disability Services Center", "disability");
  await user("admin@murshid.edu", "مدير النظام", "System Admin", "admin");

  // ---------- Majors ----------
  const majors = [
    ["CS", "علوم الحاسب", "Computer Science", "كلية الحاسب والمعلومات", "College of Computing"],
    ["IS", "نظم المعلومات", "Information Systems", "كلية الحاسب والمعلومات", "College of Computing"],
    ["EE", "الهندسة الكهربائية", "Electrical Engineering", "كلية الهندسة", "College of Engineering"],
    ["MGT", "إدارة الأعمال", "Business Administration", "كلية إدارة الأعمال", "College of Business"]];
  for (const [code, name_ar, name_en, college_ar, college_en] of majors)
    await ins(d, "majors", { code, name_ar, name_en, college_ar, college_en, total_credits: code === "CS" ? TOTAL_CREDITS : 132 }, "code");

  // ---------- Courses ----------
  type C = [string, string, string, number, string | null, number, string, string[], string[], string];
  const courses: C[] = PLAN.map((c) => [
    c.code, c.name_ar, c.name_en, c.credits, "CS", c.level, c.coop ? "coop" : "core",
    c.prereqs, c.skills, c.desc_en]);
  // other majors keep a small catalogue so their students are not empty
  courses.push(
    ["IS201", "تحليل النظم", "Systems Analysis", 3, "IS", 3, "core", [], ["Business analysis"], "Requirements and process modeling."],
    ["IS310", "ذكاء الأعمال", "Business Intelligence", 3, "IS", 5, "core", ["IS201"], ["Power BI", "Data visualization"], "Dashboards and analytics."],
    ["EE201", "الدوائر الكهربائية", "Electric Circuits", 4, "EE", 3, "core", [], ["Circuits"], "Circuit analysis."],
    ["EE310", "الأنظمة المدمجة", "Embedded Systems", 3, "EE", 5, "core", ["EE201"], ["Arduino", "ESP32", "IoT"], "Microcontrollers and IoT."],
    ["MGT201", "مبادئ الإدارة", "Principles of Management", 3, "MGT", 2, "core", [], ["Management"], "Planning, organizing, leading."],
    ["MGT320", "ريادة الأعمال", "Entrepreneurship", 3, "MGT", 5, "elective", ["MGT201"], ["Entrepreneurship"], "Startups and business models."],
  );
  const courseMap = new Map<string, C>();
  for (const c of courses) {
    courseMap.set(c[0], c);
    await ins(
      d,
      "courses",
      {
        code: c[0], name_ar: c[1], name_en: c[2], credits: c[3], major_code: c[4], level: c[5], type: c[6],
        prereqs: c[7], skills: c[8], description_en: c[9], description_ar: `${c[1]}: ${c[9]}`,
      },
      "code"
    );
  }

  // ---------- Campus buildings & rooms ----------
  // Two buildings only: where students study, and where the administration sits.
  const buildings: [string, string, string, string, number, number, number, number, number, boolean, boolean, string[], string?][] = [
    ["A1", "المبنى الأكاديمي", "Academic Building", "academic", 110, 150, 380, 400, 3, true, true,
      ["قاعات دراسية", "مختبرات حاسب", "مكاتب أعضاء هيئة التدريس", "مكاتب الإرشاد الأكاديمي", "قاعات مذاكرة", "مصلى", "مصعد"], "07:00 - 21:00"],
    ["A2", "المبنى الإداري", "Administration Building", "admin", 560, 150, 360, 400, 3, true, true,
      ["القبول والتسجيل", "شؤون الطلاب", "التدريب التعاوني", "المكتبة", "العيادات", "الأمن", "مصعد"], "08:00 - 16:00"],
  ];
  const bId: Record<string, number> = {};
  for (const b of buildings) {
    bId[b[0]] = await ins(d, "buildings", {
      code: b[0], name_ar: b[1], name_en: b[2], category: b[3], x: b[4], y: b[5], w: b[6], h: b[7], floors: b[8],
      has_elevator: b[9], has_ramp: b[10], facilities: b[11], hours: b[12] ?? "07:00 - 17:00",
    });
  }
  const room = (b: string, room_no: string, name_ar: string, name_en: string, kind: string, floor: number, capacity = 40) =>
    ins(d, "rooms", { building_id: bId[b], room_no, name_ar, name_en, kind, floor, capacity });
  const rId: Record<string, number> = {};

  // --- A1: teaching spaces on floors 1-2, staff offices on floor 3 ---
  for (const f of [1, 2]) for (const n of [1, 2, 3, 4, 5, 6]) {
    const no = `${f}0${n}`;
    rId[`A1-${no}`] = await room("A1", no, `قاعة ${no}`, `Classroom ${no}`, "classroom", f, n <= 2 ? 120 : 40);
  }
  rId["A1-L1"] = await room("A1", "L1", "مختبر الحاسب ١", "Computer Lab 1", "lab", 1, 30);
  rId["A1-L2"] = await room("A1", "L2", "مختبر الحاسب ٢", "Computer Lab 2", "lab", 2, 30);
  rId["A1-L3"] = await room("A1", "L3", "مختبر الشبكات", "Networks Lab", "lab", 2, 24);

  const facultyRooms: [string, string, string][] = [
    ["301", "مكاتب أعضاء هيئة التدريس – جناح أ", "Faculty Offices – Wing A"],
    ["302", "مكاتب أعضاء هيئة التدريس – جناح ب", "Faculty Offices – Wing B"],
    ["310", "مكاتب الإرشاد الأكاديمي", "Academic Advising Offices"],
    ["315", "مكتب رئيس القسم", "Head of Department"],
    ["320", "قاعة اجتماعات القسم", "Department Meeting Room"],
  ];
  for (const [no, ar, en] of facultyRooms) rId[`A1-${no}`] = await room("A1", no, ar, en, "office", 3, 8);
  rId["A1-S1"] = await room("A1", "S1", "قاعة المذاكرة الهادئة", "Quiet Study Room", "study", 1, 48);
  rId["A1-S2"] = await room("A1", "S2", "غرفة المجموعات", "Group Study Room", "study", 2, 10);

  // --- A2: every administrative service, named by its job title ---
  const adminRooms: [string, string, string, number][] = [
    ["101", "عمادة القبول والتسجيل", "Admissions & Registration", 1],
    ["105", "وحدة التدريب التعاوني والتوظيف", "Co-op & Careers Unit", 1],
    ["110", "خدمة المستفيدين", "Student Service Desk", 1],
    ["120", "مكتب الأمن والسلامة", "Security & Safety Office", 1],
    ["130", "العيادة العامة", "General Clinic", 1],
    ["135", "عيادة الأسنان", "Dental Clinic", 1],
    ["140", "مركز الإرشاد النفسي", "Counselling Centre", 1],
    ["150", "مركز خدمات ذوي الإعاقة", "Disability Services Centre", 1],
    ["201", "المكتبة الرقمية ومكتب الإعارة", "Digital Library & Loans Desk", 2],
    ["210", "صندوق الطالب والمنح", "Student Fund & Scholarships", 2],
    ["220", "الأندية والأنشطة الطلابية", "Clubs & Student Activities", 2],
    ["230", "الشؤون المالية", "Finance Office", 2],
    ["240", "مركز خدمات تقنية المعلومات", "IT Help Desk", 2],
    ["301", "مكتب عميد الكلية", "Dean of the College", 3],
    ["305", "مكتب وكيل الكلية للشؤون الأكاديمية", "Vice Dean, Academic Affairs", 3],
    ["310", "مكتب وكيل الكلية لشؤون الطلاب", "Vice Dean, Student Affairs", 3],
    ["320", "إدارة الجودة والاعتماد الأكاديمي", "Quality & Accreditation", 3],
    ["330", "قاعة الاجتماعات الكبرى", "Main Meeting Room", 3],
  ];
  for (const [no, ar, en, f] of adminRooms) rId[`A2-${no}`] = await room("A2", no, ar, en, "office", f, 8);

  // occupancy sensors on the two study spaces
  const r = rng(7);
  for (const key of ["A1-S1", "A1-S2"]) {
    const cap = key === "A1-S1" ? 48 : 10;
    const occ = Math.floor(r() * cap);
    await d.query("update rooms set occupancy=$1 where id=$2", [occ, rId[key]]);
    await ins(d, "iot_devices", {
      id: `OCC-${key}`, kind: "occupancy", building_code: key.split("-")[0], room_id: rId[key],
      label_ar: `مستشعر إشغال – ${key}`, label_en: `Occupancy sensor – ${key}`,
      last_value: JSON.stringify({ count: occ, capacity: cap }), last_seen: new Date().toISOString(),
    }, "id");
  }
  for (const b of ["A1", "A2"]) {
    await ins(d, "iot_devices", {
      id: `PANIC-${b}`, kind: "panic", building_code: b, label_ar: `زر طوارئ – ${b}`, label_en: `Panic button – ${b}`,
      last_value: JSON.stringify({ battery: 90 }), last_seen: new Date().toISOString(),
    }, "id");
  }

  // ---------- Sections for next term ----------
  const T = (h: number, m = 0) => h * 60 + m;
  const secs: [string, string, string, string[], number, number, string, number, number][] = [
    ["CS351", "171", "د. سامي", ["SUN", "TUE"], T(8), T(9, 30), "A1-101", 40, 38],
    ["CS351", "172", "د. سامي", ["MON", "WED"], T(10), T(11, 30), "A1-102", 40, 40],
    ["CS351", "173", "د. هند", ["SUN", "TUE"], T(13), T(14, 30), "A1-201", 40, 22],
    ["CS360", "181", "د. ماجد", ["SUN", "TUE"], T(10), T(11, 30), "A1-103", 40, 30],
    ["CS360", "182", "د. ماجد", ["MON", "WED"], T(8), T(9, 30), "A1-104", 40, 12],
    ["CS362", "191", "د. لمى", ["SUN", "TUE"], T(8), T(9, 30), "A1-105", 120, 90],
    ["CS362", "192", "د. لمى", ["MON", "WED"], T(13), T(14, 30), "A1-106", 120, 120],
    ["CS361", "201", "أ. ريان", ["TUE", "THU"], T(10), T(11, 30), "A1-L1", 30, 25],
    ["CS361", "202", "أ. ريان", ["SUN", "TUE"], T(13), T(14, 30), "A1-L2", 30, 10],
    ["CS476", "211", "د. عبير", ["MON", "WED"], T(10), T(11, 30), "A1-L2", 30, 29],
    ["CS476", "212", "د. عبير", ["THU"], T(8), T(10, 45), "A1-L1", 30, 15],
    ["CS363", "221", "د. ماجد", ["MON", "WED"], T(13), T(14, 30), "A1-202", 40, 20],
    ["CS364", "231", "د. هند", ["MON", "WED"], T(8), T(9, 30), "A1-203", 40, 18],
    ["CS477", "241", "أ. ريان", ["SUN", "TUE"], T(15), T(16, 30), "A1-L1", 30, 8],
    ["CS353", "341", "د. لمى", ["MON", "WED"], T(10), T(11, 15), "A1-104", 40, 30],
    ["CS350", "351", "د. عبير", ["SUN", "TUE"], T(13), T(14, 15), "A1-104", 40, 30]];
  const sectionIds: Record<string, number> = {};
  for (const s of secs) {
    sectionIds[`${s[0]}-${s[1]}`] = await ins(d, "sections", {
      course_code: s[0], section_no: s[1], term: NEXT_TERM, instructor: s[2], instructor_id: facultyId[s[2]] ?? null, days: s[3],
      start_min: s[4], end_min: s[5], room_id: rId[s[6]], capacity: s[7], enrolled: s[8],
    });
  }
  // current-term sections (for "today's classes" on the dashboard)
  const cur: [string, string, string[], number, number, string, string][] = [
    ["CS360", "151", ["SUN", "TUE", "THU"], T(8), T(9, 15), "A1-201", "د. عبير"],
    ["CS361", "161", ["MON", "WED"], T(10), T(11, 15), "A1-202", "د. لمى"],
    ["CS363", "141", ["SUN", "TUE"], T(11, 30), T(12, 45), "A1-105", "د. هند"],
    ["CS242", "131", ["SUN", "TUE"], T(15), T(16, 15), "A1-103", "د. هند"],
    ["CS350", "111", ["MON", "WED"], T(15), T(16, 15), "A1-104", "د. عبير"],
    ["CS240", "101", ["SUN", "TUE"], T(9, 30), T(10, 45), "A1-204", "د. لمى"],
    ["CS353", "121", ["MON", "WED"], T(13), T(14, 15), "A1-203", "د. فاطمة"]];
  for (const c of cur)
    sectionIds[`CUR-${c[0]}`] = await ins(d, "sections", {
      course_code: c[0], section_no: c[1], term: CURRENT_TERM, instructor: c[6], instructor_id: facultyId[c[6]], days: c[2],
      start_min: c[3], end_min: c[4], room_id: rId[c[5]], capacity: 40, enrolled: 35,
    });

  // ---------- Students ----------
  const addStudent = async (
    email: string, name_ar: string, name_en: string, s: Record<string, unknown>
  ) => {
    const id = await user(email, name_ar, name_en, "student");
    await ins(d, "students", { user_id: id, advisor_id: advisor, ...s }, "user_id");
    return id as number;
  };
  const sara = await addStudent("student@murshid.edu", "سارة", "Sara", {
    student_no: "442100123", major_code: "CS", level: 5, gpa: 2.40, prev_gpa: 2.85, credits_done: 27, max_credits: 14,
    attendance_rate: 0.82, warnings: 1, skills: ["Python", "Java", "SQL", "Git", "Problem solving", "English"],
    career_goal: "Data Analyst", interests: ["الذكاء الاصطناعي", "تحليل البيانات", "التصميم"], study_style: "مجموعات صغيرة",
    free_slots: ["SUN-PM", "TUE-PM", "WED-AM"], seeking_roommate: true,
    roommate: JSON.stringify({ sleep: "early", clean: 4, quiet: 4, guests: 2, hobbies: ["قراءة", "رياضة"] }),
    points: 120, consent_wellbeing: true, financial_need: true, gender: "F",
  });
  // A believable level-5 record: she passed most of levels 1-3, failed CS242,
  // and the weighted average of these ten courses is exactly the 2.40 shown.
  const hist: [string, string, string, number][] = [
    ["CS230", "2024-FA", "B+", 3.5], ["CS231", "2024-FA", "B", 3],
    ["CS240", "2025-SP", "C", 2], ["CS241", "2025-SP", "C+", 2.5],
    ["CS242", "2025-SP", "F", 0], ["CS243", "2025-SP", "B+", 3.5],
    ["CS350", "2025-FA", "B", 3], ["CS351", "2025-FA", "C", 2],
    ["CS352", "2025-FA", "B", 3], ["CS353", "2025-FA", "D+", 1.5],
  ];
  for (const [c, term, g, pts] of hist)
    await ins(d, "enrollments", {
      student_id: sara, course_code: c, term, grade: g, points: pts,
      status: pts === 0 ? "failed" : "completed",
    });
  const saraAbs: Record<string, number> = { CS360: 3, CS361: 6, CS363: 2, CS242: 7 };
  for (const c of ["CS360", "CS361", "CS363", "CS242"])
    await ins(d, "enrollments", { student_id: sara, course_code: c, term: CURRENT_TERM, status: "in_progress", section_id: sectionIds[`CUR-${c}`] ?? null, absences: saraAbs[c] });

  const firstAr = ["محمد", "عبدالله", "فيصل", "نواف", "ريم", "لينا", "جود", "عبدالرحمن", "تركي", "شهد", "هيا", "يوسف", "رغد", "بدر", "دانة", "سلطان", "أسماء", "ماجد", "لمى", "سعود", "غلا", "مشاري", "وعد", "راكان", "ليان", "زياد", "مها", "حمد", "نوف", "عمر"];
  const firstEn = ["Mohammed", "Abdullah", "Faisal", "Nawaf", "Reem", "Lina", "Jood", "Abdulrahman", "Turki", "Shahad", "Haya", "Yousef", "Raghad", "Bader", "Dana", "Sultan", "Asma", "Majed", "Lama", "Saud", "Ghala", "Mishari", "Waad", "Rakan", "Layan", "Ziyad", "Maha", "Hamad", "Nouf", "Omar"];
  const fem = new Set([4, 5, 6, 9, 10, 12, 14, 16, 18, 20, 22, 24, 26, 28]);
  const skillPool = ["Python", "Java", "SQL", "React", "JavaScript", "Power BI", "Excel", "Git", "Linux", "Docker", "Machine learning", "Flutter", "Cybersecurity", "UX", "Arduino", "Communication", "Leadership", "Data visualization"];
  const goals = ["Data Analyst", "Software Engineer", "Cybersecurity Analyst", "AI Engineer", "UX Designer", "Product Manager", "Cloud Engineer"];
  const slots = ["SUN-AM", "SUN-PM", "MON-AM", "MON-PM", "TUE-AM", "TUE-PM", "WED-AM", "WED-PM", "THU-AM", "THU-PM"];
  const studentIds: number[] = [sara];
  for (let i = 0; i < 30; i++) {
    const major = i < 18 ? "CS" : ["IS", "EE", "MGT"][i % 3];
    const gpa = Math.round((1.6 + r() * 2.4) * 100) / 100;
    const prev = Math.min(4, Math.round((gpa + (r() - 0.35) * 0.8) * 100) / 100);
    const pick = <T,>(arr: T[], n: number) => [...arr].sort(() => r() - 0.5).slice(0, n);
    const id = await addStudent(
      `s${i + 1}@murshid.edu`,
      `${firstAr[i]}`,
      `${firstEn[i]}`,
      {
        student_no: `44210${String(200 + i)}`, major_code: major, level: 1 + Math.floor(r() * 8), gpa, prev_gpa: Math.max(0, prev),
        credits_done: Math.floor(r() * 120), attendance_rate: Math.round((0.7 + r() * 0.3) * 100) / 100,
        warnings: gpa < 2 ? 1 + Math.floor(r() * 2) : 0, skills: pick(skillPool, 3 + Math.floor(r() * 4)),
        career_goal: goals[Math.floor(r() * goals.length)], study_style: ["مجموعات صغيرة", "منفرد", "نقاش وشرح"][i % 3],
        free_slots: pick(slots, 4), seeking_roommate: r() > 0.5, gender: fem.has(i) ? "F" : "M",
        roommate: JSON.stringify({ sleep: r() > 0.5 ? "early" : "late", clean: 1 + Math.floor(r() * 5), quiet: 1 + Math.floor(r() * 5), guests: 1 + Math.floor(r() * 5), hobbies: pick(["قراءة", "رياضة", "ألعاب", "طبخ", "برمجة", "تصوير"], 2) }),
        points: Math.floor(r() * 300), consent_wellbeing: r() > 0.3, is_new: i % 7 === 0, financial_need: r() > 0.7,
      }
    );
    studentIds.push(id);
    if (major === "CS") {
      for (const c of pick(["CS350", "CS353", "CS352", "CS351", "CS360", "CS240"], 3))
        await ins(d, "enrollments", { student_id: id, course_code: c, term: CURRENT_TERM, status: "in_progress", section_id: sectionIds[`CUR-${c}`] ?? null, absences: Math.floor(r() * 9) });
    }
  }
  // ---------- Named personas: every stage of the student journey ----------
  // [email, name_ar, name_en, extra student fields, current-term courses]
  const personas: [string, string, string, Record<string, unknown>, string[]][] = [
    // مستجدون (السنة الأولى)
    ["new1@murshid.edu", "جنى", "Jana", {
      student_no: "446100001", major_code: "CS", level: 1, gpa: 0, prev_gpa: null, credits_done: 0, max_credits: 15,
      attendance_rate: 1.0, skills: ["English", "Communication"], career_goal: "Software Engineer",
      interests: ["البرمجة", "الروبوتات"], study_style: "نقاش وشرح", free_slots: ["SUN-PM", "MON-PM", "WED-PM"],
      points: 10, is_new: true, consent_wellbeing: true, gender: "F", status: "active",
      story: "طالبة مستجدة في أول فصل دراسي، تحتاج تعريفًا بالحرم والخدمات.",
    }, []],
    ["new2@murshid.edu", "عزام", "Azzam", {
      student_no: "446100002", major_code: "IS", level: 1, gpa: 0, credits_done: 0, max_credits: 15,
      attendance_rate: 0.97, skills: ["Excel"], career_goal: "Product Manager", interests: ["ريادة الأعمال"],
      study_style: "مجموعات صغيرة", free_slots: ["SUN-AM", "TUE-AM"], points: 5, is_new: true,
      financial_need: true, gender: "M", status: "active", story: "طالب مستجد ويبحث عن منحة تغطي الرسوم.",
    }, []],
    ["new3@murshid.edu", "تالا", "Tala", {
      student_no: "446100003", major_code: "CS", level: 2, gpa: 3.18, prev_gpa: 3.05, credits_done: 16, max_credits: 17,
      attendance_rate: 0.93, skills: ["Python", "Git"], career_goal: "AI Engineer", interests: ["الذكاء الاصطناعي"],
      study_style: "منفرد", free_slots: ["MON-AM", "WED-AM"], points: 40, gender: "F", status: "active",
      story: "أنهت سنتها الأولى بمعدل جيد وتبحث عن نادٍ تقني.",
    }, ["CS240"]],
    // منتصف الدراسة
    ["mid1@murshid.edu", "دلال", "Dalal", {
      student_no: "444100010", major_code: "CS", level: 5, gpa: 3.61, prev_gpa: 3.48, credits_done: 72, max_credits: 18,
      attendance_rate: 0.96, skills: ["Python", "SQL", "Java", "Git", "Machine learning"], career_goal: "AI Engineer",
      interests: ["الذكاء الاصطناعي", "البحث العلمي"], study_style: "مجموعات صغيرة",
      free_slots: ["SUN-PM", "TUE-PM"], points: 210, gender: "F", status: "active",
      story: "متفوقة في منتصف الخطة، مرشحة لمساعدة زملائها كمدرّسة أقران.",
    }, ["CS350", "CS353", "CS352"]],
    ["mid2@murshid.edu", "طلال", "Talal", {
      student_no: "444100011", major_code: "IS", level: 4, gpa: 2.12, prev_gpa: 2.45, credits_done: 54, max_credits: 13,
      attendance_rate: 0.74, warnings: 2, skills: ["Excel", "Communication"], career_goal: "Data Analyst",
      interests: ["الرياضة"], study_style: "نقاش وشرح", free_slots: ["MON-PM", "WED-PM"], points: 60,
      consent_wellbeing: true, financial_need: true, gender: "M", status: "active",
      story: "معدله منخفض وغيابه مرتفع؛ حالة إنذار مبكر تحتاج تدخل المرشد.",
    }, ["CS350"]],
    ["mid3@murshid.edu", "معاذ", "Muath", {
      student_no: "444100012", major_code: "EE", level: 5, gpa: 2.88, prev_gpa: 2.8, credits_done: 68, max_credits: 16,
      attendance_rate: 0.9, skills: ["Arduino", "C", "Linux"], career_goal: "Cloud Engineer",
      interests: ["الأنظمة المدمجة"], study_style: "منفرد", free_slots: ["TUE-AM", "THU-AM"], points: 95,
      gender: "M", status: "active", story: "طالب هندسة في منتصف الخطة يبحث عن تدريب صيفي.",
    }, []],
    // على وشك التخرج — يبحثون عن تدريب/وظيفة
    ["grad1@murshid.edu", "منيرة", "Munira", {
      student_no: "442100050", major_code: "CS", level: 8, gpa: 3.84, prev_gpa: 3.79, credits_done: 122, max_credits: 12,
      attendance_rate: 0.98, skills: ["Python", "SQL", "Power BI", "Data visualization", "Machine learning", "Communication"],
      career_goal: "Data Analyst", interests: ["تحليل البيانات"], study_style: "مجموعات صغيرة",
      free_slots: ["SUN-AM", "MON-AM"], points: 380, gender: "F", status: "active",
      story: "تتخرج هذا الفصل وتبحث عن تدريب تعاوني ثم وظيفة في تحليل البيانات.",
    }, ["CS476"]],
    ["grad2@murshid.edu", "فراس", "Firas", {
      student_no: "442100051", major_code: "CS", level: 8, gpa: 3.05, prev_gpa: 3.0, credits_done: 118, max_credits: 15,
      attendance_rate: 0.88, skills: ["Java", "JavaScript", "React", "Git", "Docker"], career_goal: "Software Engineer",
      interests: ["تطوير الويب"], study_style: "منفرد", free_slots: ["TUE-PM", "THU-PM"], points: 240,
      gender: "M", status: "active", story: "على وشك التخرج ويقدّم على التدريب التعاوني في تطوير البرمجيات.",
    }, ["CS352"]],
    ["grad3@murshid.edu", "رهف", "Rahaf", {
      student_no: "442100052", major_code: "IS", level: 7, gpa: 3.42, prev_gpa: 3.3, credits_done: 109, max_credits: 16,
      attendance_rate: 0.94, skills: ["SQL", "Power BI", "Excel", "Communication", "UX"], career_goal: "Product Manager",
      interests: ["التحول الرقمي"], study_style: "نقاش وشرح", free_slots: ["SUN-PM", "WED-AM"], points: 260,
      gender: "F", status: "active", story: "تبحث عن تدريب صيفي في تحليل الأعمال قبل فصل التخرج.",
    }, []],
    // خريجون على رأس العمل — قصص نجاح
    ["alum1@murshid.edu", "بسام", "Bassam", {
      student_no: "441100001", major_code: "CS", level: 8, gpa: 3.55, prev_gpa: 3.5, credits_done: 132, max_credits: 0,
      attendance_rate: 0.95, skills: ["Python", "SQL", "Power BI", "Machine learning", "Communication"],
      career_goal: "Data Analyst", study_style: "منفرد", free_slots: [], points: 420, gender: "M",
      status: "graduated", grad_term: "2025-SP", employer: "شركة الأفق للتقنية (افتراضية)", job_title: "محلل بيانات",
      story: "أنهى التدريب التعاوني في الشركة نفسها ثم حصل على وظيفة بدوام كامل بعد التخرج.",
    }, []],
    ["alum2@murshid.edu", "أروى", "Arwa", {
      student_no: "441100002", major_code: "IS", level: 8, gpa: 3.9, prev_gpa: 3.88, credits_done: 132, max_credits: 0,
      attendance_rate: 0.99, skills: ["SQL", "Power BI", "Excel", "Leadership", "Communication"],
      career_goal: "Product Manager", study_style: "مجموعات صغيرة", free_slots: [], points: 500, gender: "F",
      status: "graduated", grad_term: "2025-FA", employer: "بنك الواحة (افتراضي)", job_title: "محللة أعمال",
      story: "تدرّبت صيفًا في الاستشارات ثم وُظّفت في البنك بعد التخرج مباشرة.",
    }, []],
    ["alum3@murshid.edu", "سلمان", "Salman", {
      student_no: "441100003", major_code: "EE", level: 8, gpa: 3.2, prev_gpa: 3.1, credits_done: 132, max_credits: 0,
      attendance_rate: 0.92, skills: ["Arduino", "C", "Linux", "Docker"], career_goal: "Cloud Engineer",
      study_style: "منفرد", free_slots: [], points: 300, gender: "M",
      status: "graduated", grad_term: "2025-SP", employer: "شركة سحاب (افتراضية)", job_title: "مهندس أنظمة",
      story: "بدأ متدربًا في الأنظمة المدمجة وانتقل لهندسة الأنظمة السحابية بعد التخرج.",
    }, []],

    // ---------- حسابات العرض الأربعة (للعرض أمام اللجنة) ----------
    // ١) طالب السنة الثالثة المتعثر: مؤشر خطر مرتفع يظهر في لوحة المرشد.
    [DEMO_ACCOUNTS.struggling, "علي الوصيبعي", "Ali Alwosaibi", {
      student_no: "443100301", major_code: "CS", level: 5, gpa: 1.95, prev_gpa: 2.38, credits_done: 24, max_credits: 13,
      attendance_rate: 0.81, warnings: 1,
      skills: ["Java", "HTML", "Communication"], career_goal: "Software Engineer",
      interests: ["البرمجة", "تطوير الويب"], study_style: "نقاش وشرح",
      free_slots: ["SUN-PM", "TUE-PM", "WED-PM"], points: 55,
      consent_wellbeing: true, financial_need: true, gender: "M", status: "active",
      story: "طالب في السنة الثالثة متعثر في عدة مقررات: رسوب في مقررين ومعدل أقل من ٢٫٠ وإنذار أكاديمي واحد، ونسبة حضوره ٨١٪. حالة تدخّل مبكر.",
    }, ["CS242", "CS360", "CS361", "CS363"]],

    // ٢) الطالب المستجد: لا سجل أكاديمي بعد، يحتاج التهيئة والتعريف بالخدمات.
    [DEMO_ACCOUNTS.freshman, "محمد الرزيحان", "Mohammed Alrazihan", {
      student_no: "446100310", major_code: "CS", level: 1, gpa: 0, prev_gpa: null, credits_done: 0, max_credits: 15,
      attendance_rate: 1.0,
      skills: ["English", "Communication"], career_goal: "Software Engineer",
      interests: ["البرمجة", "الأمن السيبراني"], study_style: "مجموعات صغيرة",
      free_slots: ["SUN-AM", "MON-AM", "WED-AM"], points: 5,
      is_new: true, consent_wellbeing: true, gender: "M", status: "active",
      story: "طالب مستجد في فصله الأول: يحتاج التعريف بالحرم الجامعي والخدمات وبناء جدول المستوى الأول.",
    }, []],

    // ٣) خريج بمستوى متوسط يبحث عن تدريب تعاوني — يُقارَن بأمجاد على الفرصة نفسها.
    [DEMO_ACCOUNTS.averageGrad, "محمد منلا", "Mohammed Munla", {
      student_no: "442100320", major_code: "CS", level: 8, gpa: 2.71, prev_gpa: 2.68, credits_done: 57, max_credits: 15,
      attendance_rate: 0.88, warnings: 0,
      skills: ["Python", "Java", "Git", "Excel", "Communication"], career_goal: "Software Engineer",
      interests: ["تطوير البرمجيات"], study_style: "منفرد",
      free_slots: ["TUE-PM", "THU-PM"], points: 150, gender: "M", status: "active",
      story: "في فصل التخرج بمستوى متوسط ويقدّم على التدريب التعاوني؛ ينقصه ٣ من مهارات الفرصة فتقلّ نسبة تطابقه.",
    }, ["CS479", "CS489"]],

    // ٤) خريجة متفوقة — الأفضلية لها على الفرصة نفسها (تطابق ١٠٠٪).
    [DEMO_ACCOUNTS.topGrad, "أمجاد الزهراني", "Amjad Alzahrani", {
      student_no: "442100330", major_code: "CS", level: 8, gpa: 3.94, prev_gpa: 3.91, credits_done: 63, max_credits: 15,
      attendance_rate: 0.99, warnings: 0,
      skills: ["Python", "SQL", "Power BI", "Data visualization", "Machine learning", "Git", "Communication", "English"],
      career_goal: "Data Analyst", interests: ["تحليل البيانات", "الذكاء الاصطناعي"], study_style: "مجموعات صغيرة",
      free_slots: ["SUN-AM", "MON-AM"], points: 430, gender: "F", status: "active",
      story: "في فصل التخرج بتقدير ممتاز، تمتلك كامل مهارات الفرصة فتحصل على أعلى نسبة تطابق أمام جهة التدريب.",
    }, ["CS490"]]];
  const personaId: Record<string, number> = {};
  for (const [email, ar, en, extra, courses] of personas) {
    const id = await addStudent(email, ar, en, {
      roommate: JSON.stringify({}), interests: [], skills: [], free_slots: [], ...extra,
    });
    personaId[email] = id;
    studentIds.push(id);
    for (const c of courses)
      await ins(d, "enrollments", {
        student_id: id, course_code: c, term: CURRENT_TERM, status: "in_progress",
        section_id: sectionIds[`CUR-${c}`] ?? null, absences: 0,
      });
  }

  // ---------- سجلات حسابات العرض الأربعة ----------
  // تُبنى السجلات بتقديرات حقيقية حتى يكون المعدل المعروض مطابقًا لمتوسط التقديرات،
  // وحتى تعمل حسابات الخطر والتوصيات والخطة على بيانات متسقة لا على أرقام مكتوبة باليد.
  const PTS: Record<string, number> = { "A+": 4, A: 3.75, "B+": 3.5, B: 3, "C+": 2.5, C: 2, "D+": 1.5, D: 1, F: 0 };
  const tx = async (email: string, rows: [string, string, string][], prog: string[] = [], abs: Record<string, number> = {}) => {
    const id = personaId[email];
    if (!id) return;
    for (const [code, term, grade] of rows)
      await ins(d, "enrollments", {
        student_id: id, course_code: code, term, grade, points: PTS[grade] ?? 0,
        status: grade === "F" ? "failed" : "completed",
      });
    for (const code of prog)
      await ins(d, "enrollments", {
        student_id: id, course_code: code, term: CURRENT_TERM, status: "in_progress",
        section_id: sectionIds[`CUR-${code}`] ?? null, absences: abs[code] ?? 0,
      });
  };
  const term4 = (i: number) => ["2023-FA", "2024-SP", "2024-FA", "2025-SP", "2025-FA", "2026-SP"][i];

  // علي الوصيبعي: ٨ مقررات ناجحة (٢٤ ساعة) + رسوب في CS242 و CS351 → معدل ١٫٩٥
  await tx(DEMO_ACCOUNTS.struggling, [
    ["CS230", term4(0), "B"], ["CS231", term4(0), "B"],
    ["CS240", term4(1), "C+"], ["CS241", term4(1), "C"], ["CS242", term4(1), "F"],
    ["CS243", term4(2), "B"], ["CS350", term4(2), "C"], ["CS351", term4(2), "F"],
    ["CS352", term4(3), "C+"], ["CS353", term4(3), "D+"],
  ]);

  // محمد منلا: ١٩ مقررًا (٥٧ ساعة) بتقديرات متوسطة → معدل ٢٫٧١، وبقي له مقرران
  await tx(DEMO_ACCOUNTS.averageGrad, [
    ["CS230", term4(0), "B+"], ["CS231", term4(0), "A"],
    ["CS240", term4(1), "B"], ["CS241", term4(1), "C+"], ["CS242", term4(1), "C"], ["CS243", term4(1), "C+"],
    ["CS350", term4(2), "B"], ["CS351", term4(2), "C"], ["CS352", term4(2), "B+"], ["CS353", term4(2), "C+"],
    ["CS360", term4(3), "B"], ["CS361", term4(3), "A"], ["CS362", term4(3), "C"], ["CS363", term4(3), "C+"],
    ["CS364", term4(4), "B"], ["CS475", term4(4), "C"], ["CS476", term4(4), "B+"],
    ["CS477", term4(5), "C"], ["CS478", term4(5), "D+"],
  ]);

  // أمجاد الزهراني: ٢١ مقررًا (٦٣ ساعة) بتقديرات ممتازة → معدل ٣٫٩٤، ومشروع التخرج جارٍ
  await tx(DEMO_ACCOUNTS.topGrad, [
    ["CS230", term4(0), "A"], ["CS231", term4(0), "A+"],
    ["CS240", term4(1), "A+"], ["CS241", term4(1), "A"], ["CS242", term4(1), "A+"], ["CS243", term4(1), "A+"],
    ["CS350", term4(2), "A+"], ["CS351", term4(2), "A"], ["CS352", term4(2), "A+"], ["CS353", term4(2), "A+"],
    ["CS360", term4(3), "A+"], ["CS361", term4(3), "A+"], ["CS362", term4(3), "A+"], ["CS363", term4(3), "A"],
    ["CS364", term4(4), "A+"], ["CS475", term4(4), "A+"], ["CS476", term4(4), "A+"],
    ["CS477", term4(5), "A"], ["CS478", term4(5), "A+"], ["CS479", term4(5), "A+"], ["CS489", term4(5), "A+"],
  ]);

  // make a few peers strong in Sara's weak subjects (tutors)
  await d.query("update students set gpa=3.9 where user_id = any($1)", [[studentIds[3], studentIds[8]]]);
  await ins(d, "enrollments", { student_id: studentIds[3], course_code: "CS353", term: "2025-FA", grade: "A+", points: 4, status: "completed" });
  await ins(d, "enrollments", { student_id: studentIds[8], course_code: "CS353", term: "2025-FA", grade: "A", points: 4, status: "completed" });

  // The plan is 69 credit hours, not the 132 the generic numbers assumed —
  // rescale every CS student so "credits earned" matches their level.
  await d.query(
    `update students set credits_done = case
        when coalesce(status,'active') = 'graduated' then $1
        else least($1 - 6, greatest(0, (level - 1) * 10)) end
      where major_code = 'CS'`,
    [TOTAL_CREDITS]
  );
  await d.query("update students set credits_done = 27 where student_no = '442100123'");
  // حسابات العرض: الساعات المنجزة مطابقة لعدد المقررات في سجل كل طالب
  for (const [no, cr] of [["443100301", 24], ["446100310", 0], ["442100320", 57], ["442100330", 63]] as const)
    await d.query("update students set credits_done = $1 where student_no = $2", [cr, no]);
  // غياب علي الوصيبعي في مقررات الفصل الحالي (يظهر في كشف الحضور ولوحة المرشد)
  for (const [code, n] of [["CS242", 6], ["CS360", 5], ["CS361", 3], ["CS363", 4]] as const)
    await d.query(
      "update enrollments set absences=$1 where course_code=$2 and term=$3 and student_id=(select user_id from students where student_no='443100301')",
      [n, code, CURRENT_TERM]
    );

  // ---------- Library ----------
  const books: [string, string, number, string, string, string[], string[], string][] = [
    ["Introduction to Algorithms", "Cormen, Leiserson, Rivest, Stein", 2022, "Computer Science", "en", ["algorithms", "complexity", "dynamic programming", "graphs"], ["CS353", "CS240"], "The standard reference on algorithm design and analysis."],
    ["Data Structures and Algorithms in Java", "Goodrich, Tamassia", 2014, "Computer Science", "en", ["data structures", "java", "trees", "hashing"], ["CS240", "CS231"], "Data structures explained with Java implementations."],
    ["Database System Concepts", "Silberschatz, Korth, Sudarshan", 2019, "Computer Science", "en", ["databases", "sql", "normalization", "transactions"], ["CS350"], "Comprehensive introduction to database systems."],
    ["Operating System Concepts", "Silberschatz, Galvin, Gagne", 2018, "Computer Science", "en", ["operating systems", "processes", "memory"], ["CS351"], "Classic OS textbook covering processes, memory and storage."],
    ["Computer Networking: A Top-Down Approach", "Kurose, Ross", 2021, "Computer Science", "en", ["networks", "tcp/ip", "internet"], ["CS360"], "Networking concepts starting from the application layer."],
    ["Artificial Intelligence: A Modern Approach", "Russell, Norvig", 2020, "Artificial Intelligence", "en", ["ai", "search", "agents", "machine learning"], ["CS362"], "The leading AI textbook."],
    ["Hands-On Machine Learning with Scikit-Learn, Keras, and TensorFlow", "Aurélien Géron", 2022, "Artificial Intelligence", "en", ["machine learning", "deep learning", "python"], ["CS475", "CS476"], "Practical machine learning with Python."],
    ["Speech and Language Processing", "Jurafsky, Martin", 2024, "Artificial Intelligence", "en", ["nlp", "language models", "transformers"], ["CS242"], "Foundations of NLP and large language models."],
    ["Python for Data Analysis", "Wes McKinney", 2022, "Data Science", "en", ["pandas", "python", "data analysis"], ["CS476"], "Data wrangling with pandas and NumPy."],
    ["Storytelling with Data", "Cole Nussbaumer Knaflic", 2015, "Data Science", "en", ["data visualization", "dashboards", "communication"], ["CS476", "IS310"], "How to communicate insights visually."],
    ["Software Engineering", "Ian Sommerville", 2015, "Software Engineering", "en", ["software engineering", "requirements", "testing", "agile"], ["CS352"], "Software processes, requirements, design and testing."],
    ["Clean Code", "Robert C. Martin", 2008, "Software Engineering", "en", ["clean code", "refactoring", "best practices"], ["CS352", "CS231"], "Writing readable, maintainable code."],
    ["Computer Organization and Design", "Patterson, Hennessy", 2020, "Computer Science", "en", ["computer architecture", "cpu", "risc-v"], ["CS241"], "Hardware/software interface."],
    ["Discrete Mathematics and Its Applications", "Kenneth Rosen", 2018, "Mathematics", "en", ["discrete math", "logic", "graphs", "proofs"], [], "Standard discrete mathematics textbook."],
    ["Linear Algebra and Its Applications", "David C. Lay", 2020, "Mathematics", "en", ["linear algebra", "matrices", "eigenvalues"], [], "Linear algebra with applications."],
    ["Calculus: Early Transcendentals", "James Stewart", 2020, "Mathematics", "en", ["calculus", "derivatives", "integrals"], [], "Widely used calculus textbook."],
    ["Probability and Statistics for Engineers and Scientists", "Walpole, Myers", 2016, "Mathematics", "en", ["statistics", "probability", "inference"], [], "Probability and statistics for STEM students."],
    ["Security Engineering", "Ross Anderson", 2020, "Cybersecurity", "en", ["security", "cryptography", "threats"], ["CS363", "CS243"], "Building dependable secure systems."],
    ["Don't Make Me Think", "Steve Krug", 2014, "Design", "en", ["ux", "usability", "web design"], ["CS364", "CS361"], "Common-sense approach to web usability."],
    ["Eloquent JavaScript", "Marijn Haverbeke", 2024, "Web Development", "en", ["javascript", "web", "programming"], ["CS361"], "Modern introduction to JavaScript."],
    ["Designing Data-Intensive Applications", "Martin Kleppmann", 2017, "Software Engineering", "en", ["distributed systems", "databases", "scalability", "cloud"], ["CS478", "CS350"], "Principles behind reliable, scalable systems."],
    ["Fundamentals of Electric Circuits", "Alexander, Sadiku", 2020, "Engineering", "en", ["circuits", "electrical engineering"], ["EE201"], "Circuit analysis fundamentals."],
    ["Principles of Management", "OpenStax", 2019, "Business", "en", ["management", "leadership", "organization"], ["MGT201"], "Open textbook on management."],
    ["The Lean Startup", "Eric Ries", 2011, "Business", "en", ["entrepreneurship", "startups", "innovation"], ["MGT320"], "Building startups through validated learning."],
    ["مقدمة في الذكاء الاصطناعي", "مؤلف افتراضي – نسخة تجريبية", 2023, "الذكاء الاصطناعي", "ar", ["ذكاء اصطناعي", "تعلم الآلة", "خوارزميات"], ["CS362"], "كتاب عربي مبسط يشرح أساسيات الذكاء الاصطناعي وتطبيقاته."],
    ["قواعد البيانات: المفاهيم والتطبيق", "مؤلف افتراضي – نسخة تجريبية", 2021, "علوم الحاسب", "ar", ["قواعد بيانات", "sql", "تصميم"], ["CS350"], "شرح عربي لتصميم قواعد البيانات ولغة SQL بأمثلة عملية."],
    ["مهارات البحث العلمي وكتابة التقارير", "مؤلف افتراضي – نسخة تجريبية", 2022, "مهارات", "ar", ["بحث علمي", "توثيق", "كتابة أكاديمية"], [], "دليل عملي لكتابة البحوث والتوثيق العلمي."],
    ["إدارة الوقت والضغوط للطلاب", "مؤلف افتراضي – نسخة تجريبية", 2020, "تطوير الذات", "ar", ["إدارة الوقت", "ضغوط", "صحة نفسية"], [], "استراتيجيات عملية لتنظيم الوقت وتخفيف ضغط الدراسة."]];
  const bookIds: number[] = [];
  for (const [title, author, year, category, language, kw, cc, summary] of books) {
    const copies = 1 + Math.floor(r() * 4);
    bookIds.push(
      await ins(d, "books", {
        title, author, year, category, language, keywords: kw, course_codes: cc, summary, copies,
        available: Math.max(0, copies - Math.floor(r() * 3)), isbn: `978-0-${1000 + bookIds.length}`,
        search_text: normalize([title, author, category, kw.join(" "), cc.join(" "), summary].join(" ")),
      })
    );
  }
  for (let i = 0; i < 90; i++) {
    const days = Math.floor(r() * 120);
    await d.query(
      "insert into loans (book_id, student_id, status, created_at, due_at) values ($1,$2,$3, now() - ($4 || ' days')::interval, now() - ($4 || ' days')::interval + interval '14 days')",
      [bookIds[Math.floor(Math.pow(r(), 1.6) * bookIds.length)], studentIds[Math.floor(r() * studentIds.length)], days < 14 ? "borrowed" : "returned", String(days)]
    );
  }

  // ---------- Scholarships (sample data) ----------
  const addDays = (n: number) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
  const sch: [string, string, string, string, string, number, number, string[], number, number, boolean, string, string, string[]][] = [
    ["مكافأة التفوق الدراسي", "Academic Excellence Award", "الجامعة", "internal", "2,000 ريال لكل فصل", 25, 3.5, [], 2, 10, false, "تمنح للطلاب الحاصلين على معدل ٣٫٥ فأعلى.", "For students with GPA 3.5+.", ["السجل الأكاديمي"]],
    ["إعانة صندوق الطالب", "Student Fund Aid", "صندوق الطالب", "internal", "حتى 3,000 ريال", 40, 0, [], 1, 10, true, "إعانة مالية للطلاب ذوي الظروف المادية الصعبة.", "Financial aid for students in financial need.", ["صورة الهوية", "إثبات الدخل", "خطاب شرح الحالة"]],
    ["القرض الحسن", "Interest-free Loan", "صندوق الطالب", "internal", "حتى 5,000 ريال", 60, 1.5, [], 1, 10, false, "قرض بدون فوائد يُسدد بعد التخرج أو على أقساط.", "Interest-free loan repaid in installments.", ["صورة الهوية", "كفيل من منسوبي الجامعة"]],
    ["منحة شركة الأفق للمواهب التقنية (افتراضية)", "Horizon Tech Talent Scholarship (fictional)", "شركة الأفق للتقنية", "external", "تغطية كاملة + تدريب صيفي", 18, 3.0, ["CS", "IS"], 4, 8, false, "لطلاب الحاسب المهتمين بتحليل البيانات والذكاء الاصطناعي.", "For computing students interested in data and AI.", ["السيرة الذاتية", "خطاب الدافع", "السجل الأكاديمي"]],
    ["منحة الرسوم الصيفية", "Summer Tuition Waiver", "الجامعة", "internal", "إعفاء من رسوم الفصل الصيفي", 50, 2.0, [], 3, 10, true, "إعفاء لمساعدة الطلاب على اللحاق بخطتهم الدراسية.", "Helps students catch up on their study plan.", ["خطة دراسية معتمدة من المرشد"]],
    ["منحة البحث للطلاب الموهوبين", "Undergraduate Research Grant", "عمادة البحث العلمي", "internal", "10,000 ريال لمشروع بحثي", 35, 3.25, ["CS", "EE", "IS"], 5, 10, false, "دعم مشروع بحثي تحت إشراف عضو هيئة تدريس.", "Funds a supervised research project.", ["مقترح البحث", "خطاب المشرف"]],
    ["منحة التميز الهندسي", "Engineering Excellence Scholarship", "جمعية هندسية (افتراضية)", "external", "6,000 ريال سنويًا", 70, 3.4, ["EE"], 3, 10, false, "لطلاب الهندسة المتميزين.", "For outstanding engineering students.", ["السجل الأكاديمي", "توصية"]],
    ["دعم الأجهزة المساعدة", "Assistive Technology Support", "مركز خدمات ذوي الإعاقة", "internal", "تغطية جهاز أو برنامج مساعد", 90, 0, [], 1, 10, false, "توفير أجهزة وبرامج مساعدة للطلاب ذوي الإعاقة.", "Assistive devices and software for students with disabilities.", ["تقرير طبي"]]];
  for (const s of sch)
    await ins(d, "scholarships", {
      name_ar: s[0], name_en: s[1], provider: s[2], kind: s[3], amount: s[4], deadline: addDays(s[5]), min_gpa: s[6],
      majors: s[7], min_level: s[8], max_level: s[9], need_based: s[10], description_ar: s[11], description_en: s[12], documents: s[13],
    });

  // ---------- Opportunities ----------
  const opp: [string, string, string, string[], number, number, string[], string, string, string, number][] = [
    // ملاحظة: أدنى الساعات مقياسه خطة علوم الحاسب (٦٩ ساعة)، لا ١٣٢.
    ["شركة الأفق للتقنية", "متدرب تحليل بيانات (تدريب تعاوني)", "coop", ["CS", "IS"], 2.5, 45, ["Python", "SQL", "Power BI", "Data visualization"], "الرياض", "٦ أشهر", "تحليل بيانات العملاء وبناء لوحات معلومات.", 30],
    ["شركة الأفق للتقنية", "متدرب تطوير واجهات (صيفي)", "summer", ["CS", "IS"], 2.75, 24, ["JavaScript", "React", "Git"], "الرياض", "٨ أسابيع", "تطوير واجهات ويب لمنتجات الشركة.", 20],
    ["بنك الواحة (افتراضي)", "متدرب أمن سيبراني", "coop", ["CS"], 3.0, 48, ["Cybersecurity", "Linux", "Networking"], "جدة", "٦ أشهر", "مراقبة الأحداث الأمنية وتحليل التهديدات.", 25],
    ["مستشفى الشفاء الرقمي (افتراضي)", "متدرب ذكاء اصطناعي في الصحة", "coop", ["CS"], 3.2, 51, ["Python", "Machine learning", "SQL"], "الرياض", "٧ أشهر", "نماذج تنبؤية على بيانات صحية مجهولة الهوية.", 40],
    ["مصنع النخبة (افتراضي)", "متدرب أنظمة مدمجة", "summer", ["EE"], 2.5, 60, ["Arduino", "ESP32", "C"], "الدمام", "٨ أسابيع", "تطوير أنظمة مراقبة صناعية.", 18],
    ["شركة سحاب (افتراضية)", "متدرب حوسبة سحابية", "coop", ["CS", "IS"], 2.8, 48, ["Linux", "Docker", "Cloud"], "عن بُعد", "٦ أشهر", "أتمتة البنية التحتية ونشر التطبيقات.", 35],
    ["شركة رؤية للاستشارات (افتراضية)", "متدرب تحليل أعمال", "summer", ["MGT", "IS"], 2.5, 45, ["Excel", "Communication", "Power BI"], "الرياض", "١٠ أسابيع", "دعم مشاريع التحول الرقمي.", 22],
    ["نادي الحاسب", "هاكاثون الذكاء الاصطناعي للطلاب", "hackathon", ["CS", "IS", "EE"], 0, 0, ["Python", "Teamwork"], "الحرم الجامعي", "يومان", "بناء حلول ذكية خلال ٤٨ ساعة.", 12],
    ["منصة تعليمية (افتراضية)", "دورة مجانية: أساسيات Power BI", "course", ["CS", "IS", "MGT"], 0, 0, ["Power BI", "Data visualization"], "عن بُعد", "٤ أسابيع", "دورة معتمدة بشهادة إتمام.", 45],
    ["اتحاد الأمن السيبراني الطلابي (افتراضي)", "مسابقة التقاط العلم CTF", "competition", ["CS"], 0, 30, ["Cybersecurity", "Linux"], "عن بُعد", "يوم واحد", "مسابقة أمن سيبراني للطلاب.", 16],
    ["عمادة شؤون الطلاب", "ورشة: كتابة السيرة الذاتية والمقابلات", "workshop", [], 0, 0, ["Communication"], "A2", "ساعتان", "ورشة عملية مع مختصي التوظيف.", 7],
    ["جمعية خيرية (افتراضية)", "تطوع: تعليم البرمجة للأطفال", "volunteer", ["CS", "IS"], 0, 0, ["Python", "Communication", "Leadership"], "الرياض", "٤ أسابيع", "تعليم أساسيات البرمجة، تُحتسب ساعات تطوع.", 25],
    // ---- وظائف بدوام كامل للخريجين (بعد إتمام التدريب التعاوني) ----
    ["شركة الأفق للتقنية", "محلل بيانات — وظيفة بدوام كامل", "job", ["CS", "IS"], 2.75, 60, ["Python", "SQL", "Power BI", "Data visualization"], "الرياض", "دوام كامل", "وظيفة للخريجين الجدد ممّن أتمّوا التدريب التعاوني. الراتب ٩٬٠٠٠–١٢٬٠٠٠ ريال + تأمين طبي.", 45],
    ["بنك الواحة (افتراضي)", "مهندس برمجيات (خريج جديد)", "job", ["CS"], 3.0, 63, ["Java", "SQL", "Git", "Docker"], "جدة", "دوام كامل", "برنامج توظيف الخريجين: ٦ أشهر تدريب على رأس العمل ثم تثبيت. الراتب ١٠٬٠٠٠–١٤٬٠٠٠ ريال.", 60],
    ["شركة سحاب (افتراضية)", "مهندس حوسبة سحابية — وظيفة", "job", ["CS", "IS", "EE"], 2.8, 60, ["Linux", "Docker", "Cloud", "Python"], "عن بُعد", "دوام كامل", "يُفضَّل من أنهى تدريبًا تعاونيًا في البنية التحتية. عمل عن بُعد بالكامل.", 50],
    ["مستشفى الشفاء الرقمي (افتراضي)", "أخصائي ذكاء اصطناعي — وظيفة", "job", ["CS"], 3.2, 63, ["Python", "Machine learning", "SQL"], "الرياض", "دوام كامل", "وظيفة للخريجين المتميزين في تعلم الآلة، مع مسار بحثي داخل المستشفى.", 55],
    ["شركة رؤية للاستشارات (افتراضية)", "محلل أعمال — وظيفة", "job", ["MGT", "IS"], 2.75, 120, ["Excel", "Power BI", "Communication"], "الرياض", "دوام كامل", "وظيفة بعد التدريب التعاوني، مع شهادة احترافية مدفوعة من الشركة.", 40],
    ["مصنع النخبة (افتراضي)", "مهندس أنظمة تحكم — وظيفة", "job", ["EE"], 2.6, 126, ["Arduino", "C", "Linux"], "الدمام", "دوام كامل", "وظيفة للخريجين في هندسة التحكم والأتمتة الصناعية، مع سكن وانتقالات.", 65]];
  const oppId: Record<string, number> = {};
  for (const o of opp)
    oppId[o[1]] = await ins(d, "opportunities", {
      company_id: o[0].startsWith("شركة الأفق") ? company : null, company_name: o[0], title: o[1], kind: o[2], majors: o[3],
      min_gpa: o[4], min_credits: o[5], skills: o[6], city: o[7], duration: o[8], description: o[9], deadline: addDays(o[10]),
    });

  // ---------- مقارنة أمام اللجنة: متقدمان على الفرصة نفسها ----------
  // أمجاد (متفوقة، تمتلك كامل مهارات الفرصة) مقابل محمد منلا (متوسط، ينقصه ٣ مهارات).
  // نسبة التطابق المحسوبة في matchOpportunity: ٣٠ تخصص + ٢٠ معدل + ١٥ ساعات + ٣٥ مهارات.
  const coopId = oppId["متدرب تحليل بيانات (تدريب تعاوني)"];
  if (coopId) {
    await ins(d, "applications", { opportunity_id: coopId, student_id: personaId[DEMO_ACCOUNTS.topGrad], match: 100, status: "shortlisted" });
    await ins(d, "applications", { opportunity_id: coopId, student_id: personaId[DEMO_ACCOUNTS.averageGrad], match: 74, status: "submitted" });
  }

  // ---------- Wellbeing ----------
  await ins(d, "wellbeing_alerts", { student_id: studentIds[5], level: 2, source: "academic", reason: "هبوط المعدل مع تكرار الغياب في مقررين", status: "new", shared: true });
  await ins(d, "wellbeing_alerts", { student_id: studentIds[12], level: 1, source: "academic", reason: "هبوط المعدل وارتفاع الغياب", status: "contacted", shared: true });
  await ins(d, "wellbeing_alerts", { student_id: studentIds[20], level: 2, source: "self", reason: "طلب دعم مجهول الهوية: ضغط الاختبارات", status: "new", shared: true, anonymous: true });
  await d.query("insert into appointments (student_id, staff_id, kind, starts_at, status) values ($1,$2,'counseling', now() + interval '2 days', 'confirmed')", [studentIds[12], counselor]);
  if (personaId[DEMO_ACCOUNTS.struggling])
    await ins(d, "wellbeing_alerts", {
      student_id: personaId[DEMO_ACCOUNTS.struggling], level: 3, source: "academic",
      reason: "معدل أقل من ٢٫٠ مع رسوب في مقررين وحضور ٨١٪ وإنذار أكاديمي",
      status: "new", shared: true,
    });

  // ---------- Events & deadlines ----------
  const ev: [string, string, string, number, string, string[], number][] = [
    ["ملتقى الذكاء الاصطناعي", "AI Meetup", "نادي الحاسب", 3, "A1-105", ["الذكاء الاصطناعي", "برمجة"], 2],
    ["ورشة تحليل البيانات بـ Python", "Data Analysis with Python Workshop", "نادي البيانات", 6, "A1-L1", ["تحليل البيانات", "برمجة"], 3],
    ["بطولة كرة القدم الجامعية", "Campus Football Cup", "النادي الرياضي", 8, "A2", ["رياضة"], 0],
    ["معرض التوظيف السنوي", "Annual Career Fair", "وحدة التوظيف", 14, "A2", ["توظيف"], 0],
    ["حملة التبرع بالدم", "Blood Donation Drive", "نادي التطوع", 10, "A2", ["تطوع"], 4],
    ["أمسية التصوير الفوتوغرافي", "Photography Evening", "نادي التصوير", 5, "A2", ["تصوير", "التصميم"], 0]];
  for (const e of ev)
    await d.query("insert into events (title_ar, title_en, club, starts_at, location, tags, volunteer_hours) values ($1,$2,$3, now() + ($4 || ' days')::interval + interval '4 hours', $5, $6, $7)", [e[0], e[1], e[2], String(e[3]), e[4], e[5], e[6]]);
  const dl: [string, string, number, string][] = [
    ["آخر يوم للحذف والإضافة", "Add/Drop deadline", 7, "registration"],
    ["بداية اختبارات منتصف الفصل", "Midterm exams begin", 31, "exam"],
    ["آخر يوم للاعتذار عن مقرر", "Course withdrawal deadline", 56, "registration"],
    ["آخر موعد لطلب مكافأة التفوق", "Excellence award deadline", 25, "scholarship"],
    ["بداية الاختبارات النهائية", "Final exams begin", 94, "exam"],
    ["فتح التسجيل للفصل القادم", "Registration opens for next term", 108, "registration"]];
  for (const x of dl) await ins(d, "deadlines", { title_ar: x[0], title_en: x[1], date: addDays(x[2]), kind: x[3] });

  // ---------- Notifications ----------
  const note = (uid: number, title: string, body: string, link: string) => ins(d, "notifications", { user_id: uid, title, body, link });
  await note(sara, "فرصة تدريب تطابقك بنسبة عالية", "متدرب تحليل بيانات – شركة الأفق للتقنية", "/internships");
  await note(sara, "تذكير: آخر يوم للحذف والإضافة بعد ٧ أيام", "راجع جدولك قبل الموعد", "/schedule");
  await note(sara, "كتاب مطلوب لمقررك متاح الآن", "Database System Concepts", "/library");
  await note(advisor, "٣ طلاب بمؤشر خطر مرتفع", "راجع لوحة المرشد", "/advisor");
  await note(facultyId["د. عبير"], "٤ طلاب في شعبك تجاوزوا ٥ غيابات", "راجع كشف الحضور", "/faculty");
  await note(librarian, "توقع ارتفاع الطلب على كتب قواعد البيانات", "اختبارات منتصف الفصل بعد ٤ أسابيع", "/library/admin");
  // حسابات العرض
  const pn = (email: string, title: string, body: string, link: string) =>
    personaId[email] ? note(personaId[email], title, body, link) : Promise.resolve();
  await pn(DEMO_ACCOUNTS.struggling, "خطة علاجية مقترحة لمقررَي الرسوب", "CS242 و CS351 — راجع الخطة مع مرشدك الأكاديمي", "/advising");
  await pn(DEMO_ACCOUNTS.struggling, "تنبيه حضور: تجاوزت ٥ غيابات في CS242", "الحرمان عند ٨ غيابات — تواصل مع أستاذ المقرر", "/schedule");
  await pn(DEMO_ACCOUNTS.freshman, "مرحبًا بك في جامعتك", "ابدأ من رحلتي الجامعية: جدولك، خريطة الحرم، والخدمات الطلابية", "/dashboard");
  await pn(DEMO_ACCOUNTS.freshman, "خطة المستوى الأول جاهزة", "٥ مقررات بإجمالي ١٥ ساعة مقترحة لك", "/plan");
  await pn(DEMO_ACCOUNTS.averageGrad, "تم استلام طلبك: متدرب تحليل بيانات", "شركة الأفق للتقنية — نسبة تطابقك ٧٤٪", "/internships");
  await pn(DEMO_ACCOUNTS.averageGrad, "٣ مهارات ترفع تطابقك إلى ١٠٠٪", "SQL و Power BI و Data visualization — ابدأ بدورة Power BI المجانية", "/career");
  await pn(DEMO_ACCOUNTS.topGrad, "تمت ترشيحك للمقابلة", "شركة الأفق للتقنية — متدرب تحليل بيانات، نسبة تطابقك ١٠٠٪", "/internships");
  await note(company, "متقدمان جديدان على فرصة متدرب تحليل بيانات", "أعلى تطابق: ١٠٠٪", "/partners");

  // ---------- Demo course material ----------
  const mat = await ins(d, "materials", { course_code: "CS350", title: "ملخص تجريبي – قواعد البيانات (Demo)", filename: "demo-cs210.txt", pages: 3 });
  const pages = [
    "Chapter 1 – The Relational Model. A relation is a table with rows (tuples) and columns (attributes). A primary key uniquely identifies each tuple. A foreign key references the primary key of another relation and enforces referential integrity.",
    "Chapter 2 – Normalization. First normal form (1NF) requires atomic values. Second normal form (2NF) removes partial dependencies on a composite key. Third normal form (3NF) removes transitive dependencies. BCNF requires every determinant to be a candidate key.",
    "Chapter 3 – SQL Joins. INNER JOIN returns matching rows from both tables. LEFT JOIN returns all rows from the left table and matching rows from the right. GROUP BY aggregates rows; HAVING filters groups after aggregation."];
  for (let i = 0; i < pages.length; i++)
    await ins(d, "material_pages", { material_id: mat, course_code: "CS350", page_no: i + 1, content: pages[i], search_text: normalize(pages[i]) });
}
