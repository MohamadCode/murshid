/**
 * Everything that identifies the university lives here.
 * Point this at a real institution by editing this file (or the env vars) —
 * nothing else in the codebase hard-codes the name or the email domain.
 */
export const UNIVERSITY = {
  name_ar: process.env.UNI_NAME_AR || "مُرشد",
  name_en: process.env.UNI_NAME_EN || "Murshid",
  short_ar: process.env.UNI_SHORT_AR || "مُرشد",
  /** Restrict student sign-up to these email domains. Empty = any address (testing). */
  studentEmailDomains: (process.env.UNI_EMAIL_DOMAINS || "")
    .split(",")
    .map((d) => d.trim().toLowerCase())
    .filter(Boolean),
  /** Shown in the footer and the privacy policy. */
  supportEmail: process.env.UNI_SUPPORT_EMAIL || "support@murshid.edu",
  city_ar: process.env.UNI_CITY_AR || "الرياض",
  /** Set false once a real institution is connected, to drop the demo banner. */
  isDemo: process.env.UNI_IS_DEMO !== "false",
} as const;

export function isUniversityEmail(email: string): boolean {
  // No list configured: accept any valid address. Set UNI_EMAIL_DOMAINS to lock
  // sign-up to the institution once a real university is connected.
  if (UNIVERSITY.studentEmailDomains.length === 0) return true;
  const at = email.trim().toLowerCase().split("@")[1];
  if (!at) return false;
  return UNIVERSITY.studentEmailDomains.some((d) => at === d || at.endsWith("." + d));
}

/** Official Saudi enterprise size classes (General Authority for SMEs — Monsha'at). */
export const ORG_SIZES = [
  { id: "micro", ar: "منشأة متناهية الصغر", en: "Micro enterprise", hint_ar: "٥ موظفين فأقل · إيرادات ٣ ملايين ريال فأقل" },
  { id: "small", ar: "منشأة صغيرة", en: "Small enterprise", hint_ar: "أقل من ٥٠ موظفًا · إيرادات حتى ٤٠ مليون ريال" },
  { id: "medium", ar: "منشأة متوسطة", en: "Medium enterprise", hint_ar: "٥٠ إلى ٢٥٠ موظفًا · إيرادات ٤٠ إلى ٢٠٠ مليون ريال" },
  { id: "large", ar: "منشأة كبيرة", en: "Large enterprise", hint_ar: "أكثر من ٢٥٠ موظفًا · إيرادات تتجاوز ٢٠٠ مليون ريال" },
] as const;

export type OrgSize = (typeof ORG_SIZES)[number]["id"];

export const PRIVACY_VERSION = "1.0";
