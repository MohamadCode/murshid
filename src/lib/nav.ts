import type { Role } from "./auth";
// `icon` مفتاح من components/icons.tsx (القائمة الجانبية والشريط السفلي).
export interface NavItem { href: string; ar: string; en: string; icon: string; roles: Role[]; group: string; shortAr?: string; shortEn?: string }
const S: Role[] = ["student"];
export const NAV: NavItem[] = [
  { href: "/dashboard", ar: "رحلتي الجامعية", en: "My university journey", icon: "compass", roles: S, group: "main", shortAr: "رحلتي", shortEn: "Journey" },
  { href: "/assistant", ar: "المساعد الذكي", en: "Smart assistant", icon: "chat", roles: S, group: "main", shortAr: "المساعد", shortEn: "Assistant" },
  { href: "/study", ar: "شرح المقررات والمذاكرة", en: "Course explainer", icon: "pen", roles: S, group: "main", shortAr: "المذاكرة", shortEn: "Study" },

  { href: "/advising", ar: "الإرشاد الأكاديمي", en: "Academic advising", icon: "cap", roles: S, group: "academic", shortAr: "الإرشاد", shortEn: "Advising" },
  { href: "/plan", ar: "الخطة الدراسية والمتطلبات", en: "Study plan & prerequisites", icon: "puzzle", roles: ["student", "advisor", "faculty"], group: "academic", shortAr: "الخطة", shortEn: "Plan" },
  { href: "/schedule", ar: "الجدول الدراسي", en: "Timetable", icon: "calendar", roles: S, group: "academic", shortAr: "الجدول", shortEn: "Timetable" },
  { href: "/library", ar: "المكتبة الرقمية", en: "Digital library", icon: "books", roles: ["student", "librarian"], group: "academic", shortAr: "المكتبة", shortEn: "Library" },
  { href: "/connect", ar: "زملاء الدراسة", en: "Study peers", icon: "users", roles: S, group: "academic", shortAr: "الزملاء", shortEn: "Peers" },

  { href: "/career", ar: "الجاهزية المهنية", en: "Career readiness", icon: "flag", roles: S, group: "career", shortAr: "الجاهزية", shortEn: "Career" },
  { href: "/internships", ar: "التدريب التعاوني والوظائف", en: "Co-op & jobs", icon: "briefcase", roles: S, group: "career", shortAr: "التدريب", shortEn: "Co-op" },
  { href: "/cv", ar: "السيرة الذاتية", en: "CV", icon: "file", roles: S, group: "career", shortAr: "السيرة", shortEn: "CV" },
  { href: "/scholarships", ar: "المنح والمساعدات المالية", en: "Scholarships & financial aid", icon: "award", roles: ["student", "admin"], group: "career", shortAr: "المنح", shortEn: "Aid" },

  { href: "/wellbeing", ar: "العافية والدعم الطلابي", en: "Wellbeing & student support", icon: "heart", roles: S, group: "life", shortAr: "العافية", shortEn: "Wellbeing" },
  { href: "/map", ar: "خريطة الحرم الجامعي", en: "Campus map", icon: "pin", roles: ["student", "faculty", "advisor", "counselor", "librarian", "security", "disability", "company"], group: "life", shortAr: "الخريطة", shortEn: "Map" },
  { href: "/events", ar: "الأندية والفعاليات", en: "Clubs & events", icon: "ticket", roles: S, group: "life", shortAr: "الفعاليات", shortEn: "Events" },
  { href: "/safety", ar: "السلامة والطوارئ", en: "Safety & emergencies", icon: "shield", roles: S, group: "life", shortAr: "السلامة", shortEn: "Safety" },
  { href: "/accessibility", ar: "الإتاحة والتسهيلات", en: "Accessibility & accommodations", icon: "access", roles: S, group: "life", shortAr: "الإتاحة", shortEn: "Access" },

  { href: "/faculty", ar: "شُعبي وطلابي", en: "My sections", icon: "users", roles: ["faculty"], group: "staff", shortAr: "شُعبي", shortEn: "Sections" },
  { href: "/advisor", ar: "متابعة الطلاب والإنذار المبكر", en: "Advisees & early warning", icon: "compass", roles: ["advisor"], group: "staff", shortAr: "المتابعة", shortEn: "Advisees" },
  { href: "/health", ar: "المتابعة الصحية والنفسية", en: "Health & counselling", icon: "pulse", roles: ["counselor", "doctor", "dentist"], group: "staff", shortAr: "العيادات", shortEn: "Clinics" },
  { href: "/library/admin", ar: "إدارة المكتبة", en: "Library administration", icon: "book", roles: ["librarian"], group: "staff", shortAr: "المكتبة", shortEn: "Library" },
  { href: "/security", ar: "الأمن والسلامة", en: "Campus security", icon: "shield", roles: ["security"], group: "staff", shortAr: "الأمن", shortEn: "Security" },
  { href: "/accessibility/admin", ar: "خدمات ذوي الإعاقة", en: "Disability services", icon: "access", roles: ["disability"], group: "staff", shortAr: "الإتاحة", shortEn: "Access" },
  { href: "/partners", ar: "بوابة جهات التدريب والتوظيف", en: "Employer portal", icon: "building", roles: ["company"], group: "staff", shortAr: "جهات التدريب", shortEn: "Partners" },
  { href: "/admin", ar: "لوحة الإدارة والمؤشرات", en: "Administration & analytics", icon: "chart", roles: ["admin"], group: "staff", shortAr: "الإدارة", shortEn: "Admin" },
  { href: "/admin/student", ar: "السجلات الأكاديمية", en: "Academic records", icon: "clipboard", roles: ["admin", "advisor"], group: "staff", shortAr: "السجلات", shortEn: "Records" },
  { href: "/admin/users", ar: "المستخدمون والصلاحيات", en: "Users & roles", icon: "user", roles: ["admin"], group: "staff", shortAr: "المستخدمون", shortEn: "Users" },
  { href: "/admin/audit", ar: "سجل التدقيق", en: "Audit log", icon: "list", roles: ["admin"], group: "staff", shortAr: "التدقيق", shortEn: "Audit" },
  { href: "/admin/materials", ar: "مناهج المقررات", en: "Course materials", icon: "folder", roles: ["admin", "faculty"], group: "staff", shortAr: "المناهج", shortEn: "Materials" },

  { href: "/notifications", ar: "الإشعارات", en: "Notifications", icon: "bell", roles: ["student", "faculty", "advisor", "counselor", "librarian", "security", "company", "disability", "admin"], group: "account", shortAr: "الإشعارات", shortEn: "Alerts" },
  { href: "/profile", ar: "الملف الشخصي والخصوصية", en: "Profile & privacy", icon: "user", roles: S, group: "account", shortAr: "حسابي", shortEn: "Account" },
];
export const GROUPS: Record<string, [string, string]> = {
  main: ["الرئيسية", "Main"],
  academic: ["الرحلة الأكاديمية", "Academic journey"],
  career: ["المسار المهني والمالي", "Career & finance"],
  life: ["الحياة في الحرم", "Campus life"],
  staff: ["لوحات العمل", "Workspaces"],
  account: ["الحساب", "Account"],
};
