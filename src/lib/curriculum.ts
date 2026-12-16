/**
 * The Computer Science study plan — the single source of truth for levels,
 * prerequisites, credits and summer eligibility.
 *
 * A "level" is one semester. Two levels make an academic year, and a short
 * summer term sits after every second level: a student may take one or two
 * courses in it, either to get ahead or to repeat a course they failed.
 */

export interface PlanCourse {
  code: string;
  name_ar: string;
  name_en: string;
  level: number;
  credits: number;
  /** Codes that must be passed first. All of them are required. */
  prereqs: string[];
  skills: string[];
  desc_en: string;
  /** Some courses are not offered in the short summer term. */
  summer: boolean;
  coop?: boolean;
  /** Set when the prerequisite still needs confirming by the department. */
  review?: string;
}

export const TERM_KINDS = { FALL: "FA", SPRING: "SP", SUMMER: "SU" } as const;
export const SUMMER_MAX_COURSES = 2;
export const SUMMER_MAX_CREDITS = 7;
export const LEVELS = [1, 2, 3, 4, 5, 6, 7] as const;

export const LEVEL_LABELS: Record<number, [string, string]> = {
  1: ["المستوى الأول", "Level 1"],
  2: ["المستوى الثاني", "Level 2"],
  3: ["المستوى الثالث", "Level 3"],
  4: ["المستوى الرابع", "Level 4"],
  5: ["المستوى الخامس", "Level 5"],
  6: ["المستوى السادس", "Level 6"],
  7: ["المستوى السابع — التدريب التعاوني", "Level 7 — Co-op training"],
};

export const PLAN: PlanCourse[] = [
  // ---------------- Level 1 ----------------
  { code: "CS230", name_ar: "البرمجة كائنية التوجه", name_en: "Object Oriented Programming", level: 1, credits: 3, prereqs: [], summer: true,
    skills: ["Java", "OOP", "Problem solving"], desc_en: "Classes, objects, inheritance, polymorphism and exception handling." },
  { code: "CS231", name_ar: "المنطق الرقمي", name_en: "Digital Logic", level: 1, credits: 3, prereqs: [], summer: true,
    skills: ["Digital logic", "Boolean algebra"], desc_en: "Boolean algebra, combinational and sequential circuit design." },

  // ---------------- Level 2 ----------------
  { code: "CS240", name_ar: "هياكل البيانات", name_en: "Data Structures", level: 2, credits: 3, prereqs: ["CS230"], summer: true,
    skills: ["Data structures", "Java", "Complexity"], desc_en: "Lists, stacks, queues, trees, hashing and graphs." },
  { code: "CS241", name_ar: "تنظيم ومعمارية الحاسب", name_en: "Computer Architecture and Organization", level: 2, credits: 3, prereqs: ["CS231"], summer: true,
    skills: ["Computer architecture", "Assembly"], desc_en: "Instruction sets, pipelines, memory hierarchy and I/O." },
  { code: "CS242", name_ar: "نظرية الحوسبة", name_en: "Theory of Computing", level: 2, credits: 3, prereqs: ["CS230"], summer: true,
    skills: ["Automata", "Formal languages"], desc_en: "Automata, formal languages, decidability and computability." },
  { code: "CS243", name_ar: "الرياضيات المتقطعة", name_en: "Discrete Mathematics", level: 2, credits: 3, prereqs: [], summer: true,
    skills: ["Discrete math", "Proofs", "Logic"], desc_en: "Logic, sets, relations, combinatorics, graphs and proof techniques." },

  // ---------------- Level 3 ----------------
  { code: "CS350", name_ar: "مقدمة في قواعد البيانات", name_en: "Introduction to Database", level: 3, credits: 3, prereqs: ["CS240"], summer: true,
    skills: ["SQL", "Databases", "Normalization"], desc_en: "Relational model, SQL, normalization and transactions." },
  { code: "CS351", name_ar: "نظم التشغيل", name_en: "Operating Systems", level: 3, credits: 3, prereqs: ["CS241"], summer: true,
    skills: ["Operating systems", "Concurrency", "Linux"], desc_en: "Processes, scheduling, memory management, file systems." },
  { code: "CS352", name_ar: "تحليل وتصميم النظم", name_en: "System Analysis and Design", level: 3, credits: 3, prereqs: ["CS230"], summer: true,
    skills: ["Requirements", "UML", "Business analysis"], desc_en: "Requirements engineering, modelling and system design." },
  { code: "CS353", name_ar: "تصميم وتحليل الخوارزميات", name_en: "Design and Analysis of Algorithms", level: 3, credits: 3, prereqs: ["CS240"], summer: true,
    skills: ["Algorithms", "Complexity", "Dynamic programming"], desc_en: "Greedy, divide and conquer, dynamic programming, NP-completeness." },

  // ---------------- Level 4 ----------------
  { code: "CS360", name_ar: "شبكات الحاسب", name_en: "Computer Networks", level: 4, credits: 3, prereqs: ["CS351"], summer: true,
    skills: ["Networking", "TCP/IP"], desc_en: "Layered architectures, TCP/IP, routing and network security basics." },
  { code: "CS361", name_ar: "برمجة الويب", name_en: "Web Programming", level: 4, credits: 3, prereqs: ["CS350"], summer: true,
    skills: ["JavaScript", "HTML", "React", "SQL"], desc_en: "Client and server web development with databases." },
  { code: "CS362", name_ar: "الذكاء الاصطناعي", name_en: "Artificial Intelligence", level: 4, credits: 3, prereqs: ["CS353"], summer: true,
    skills: ["AI", "Search", "Machine learning", "Python"], desc_en: "Search, knowledge representation, learning and agents." },
  { code: "CS363", name_ar: "مبادئ لغات البرمجة", name_en: "Principles of Programming Languages", level: 4, credits: 3, prereqs: ["CS240"], summer: true,
    skills: ["Programming languages", "Paradigms"], desc_en: "Syntax, semantics, type systems and language paradigms." },
  { code: "CS364", name_ar: "ريادة الأعمال والابتكار في الحوسبة", name_en: "Computing Entrepreneurship and Innovation", level: 4, credits: 3, prereqs: ["CS350"], summer: true,
    skills: ["Entrepreneurship", "Product", "Communication"], desc_en: "From idea to product: validation, business models and pitching." },

  // ---------------- Level 5 ----------------
  { code: "CS475", name_ar: "الحوسبة المتنقلة", name_en: "Mobile Computing", level: 5, credits: 3, prereqs: ["CS363"], summer: true,
    skills: ["Mobile", "Flutter", "UX"], desc_en: "Mobile platforms, app architecture and offline-first design." },
  { code: "CS476", name_ar: "الحوسبة المتوازية والموزعة", name_en: "Parallel and Distributed Computing", level: 5, credits: 3, prereqs: ["CS363"], summer: true,
    skills: ["Parallelism", "Distributed systems", "Docker"], desc_en: "Threads, message passing, distributed consistency and scaling." },
  { code: "CS479", name_ar: "مشروع التخرج ١", name_en: "Senior Project 1", level: 5, credits: 3, prereqs: ["CS350", "CS352"], summer: false,
    skills: ["Project management", "Requirements", "Teamwork"], desc_en: "Problem definition, literature review, requirements and design." },

  // ---------------- Level 6 ----------------
  { code: "CS477", name_ar: "تصميم المترجمات", name_en: "Compiler Design", level: 6, credits: 3, prereqs: ["CS363"], summer: true,
    skills: ["Compilers", "Parsing"], desc_en: "Lexical analysis, parsing, semantic analysis and code generation." },
  { code: "CS478", name_ar: "رسوميات الحاسب", name_en: "Computer Graphics", level: 6, credits: 3, prereqs: ["CS363"], summer: true,
    skills: ["Graphics", "Linear algebra"], desc_en: "Rendering pipeline, transformations, shading and texturing." },
  { code: "CS489", name_ar: "مشروع التخرج ٢", name_en: "Senior Project 2", level: 6, credits: 3, prereqs: ["CS479"], summer: false,
    skills: ["Project management", "Implementation", "Presentation"], desc_en: "Implementation, testing, evaluation and defence." },

  // ---------------- Level 7 ----------------
  { code: "CS490", name_ar: "التدريب التعاوني", name_en: "Cooperative Training", level: 7, credits: 6, prereqs: ["CS489"], summer: true, coop: true,
    skills: ["Professional practice", "Communication", "Teamwork"],
    desc_en: "A full semester (or summer term) of supervised training in industry." },
];

export const PLAN_BY_CODE = new Map(PLAN.map((c) => [c.code, c]));
export const TOTAL_CREDITS = PLAN.reduce((n, c) => n + c.credits, 0);

export const byLevel = (level: number) => PLAN.filter((c) => c.level === level);

/** Courses this student may take now: prerequisites passed and not already done. */
export function unlocked(passed: Set<string>, inProgress: Set<string> = new Set()) {
  return PLAN.filter(
    (c) => !passed.has(c.code) && !inProgress.has(c.code) && c.prereqs.every((p) => passed.has(p))
  );
}

/** Courses still blocked, with the exact missing prerequisites. */
export function blocked(passed: Set<string>) {
  return PLAN.filter((c) => !passed.has(c.code) && !c.prereqs.every((p) => passed.has(p))).map((c) => ({
    course: c,
    missing: c.prereqs.filter((p) => !passed.has(p)),
  }));
}

/** Everything that opens up once this course is passed (used to explain priorities). */
export function unlocks(code: string) {
  return PLAN.filter((c) => c.prereqs.includes(code)).map((c) => c.code);
}

/** Longest prerequisite chain from this course to the end of the plan. */
export function depth(code: string, seen = new Set<string>()): number {
  if (seen.has(code)) return 0;
  seen.add(code);
  const next = unlocks(code);
  if (!next.length) return 1;
  return 1 + Math.max(...next.map((c) => depth(c, seen)));
}
