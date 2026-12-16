// Validation and account creation for the two self-service sign-up flows.
import { q, one } from "./db";
import { isUniversityEmail, PRIVACY_VERSION, ORG_SIZES } from "./university";
import { clientIp } from "./guard";

export interface StudentDraft {
  email: string;
  name_ar: string;
  name_en?: string;
  phone: string;
  student_no: string;
  major_code: string;
  level: number;
  gender: "M" | "F";
  enrolled_year?: number;
  consent_wellbeing?: boolean;
  accept_terms: boolean;
}

export interface OrgDraft {
  email: string;
  org_name: string;
  cr_number?: string;
  size_class: string;
  sector?: string;
  city?: string;
  website?: string;
  contact_name: string;
  contact_phone: string;
  accept_terms: boolean;
}

const SAUDI_PHONE = /^(?:\+9665|009665|05)\d{8}$/;
export const normalisePhone = (p: string) => {
  const d = String(p || "").replace(/[\s-]/g, "");
  if (/^05\d{8}$/.test(d)) return "+966" + d.slice(1);
  if (/^009665\d{8}$/.test(d)) return "+" + d.slice(2);
  return d;
};

export async function validateStudent(d: Partial<StudentDraft>): Promise<string | null> {
  const email = String(d.email || "").trim().toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(email)) return "البريد الإلكتروني غير صحيح.";
  if (!isUniversityEmail(email)) return "يجب التسجيل ببريدك الجامعي.";
  if (await one("select 1 from users where lower(email)=$1", [email])) return "هذا البريد مسجّل بالفعل. استخدم «تسجيل الدخول».";
  if (!String(d.name_ar || "").trim() || String(d.name_ar).trim().length < 3) return "اكتب اسمك كاملًا.";
  if (!SAUDI_PHONE.test(String(d.phone || "").replace(/[\s-]/g, ""))) return "رقم الجوال غير صحيح (مثال: 0512345678).";
  if (!/^\d{6,12}$/.test(String(d.student_no || "").trim())) return "الرقم الجامعي غير صحيح.";
  if (await one("select 1 from students where student_no=$1", [String(d.student_no).trim()]))
    return "الرقم الجامعي مستخدم بالفعل.";
  if (!(await one("select 1 from majors where code=$1", [String(d.major_code || "")]))) return "اختر تخصصًا صحيحًا.";
  const lvl = Number(d.level);
  if (!Number.isInteger(lvl) || lvl < 1 || lvl > 8) return "اختر المستوى الدراسي.";
  if (d.gender !== "M" && d.gender !== "F") return "اختر الجنس.";
  if (!d.accept_terms) return "يجب الموافقة على الشروط وسياسة الخصوصية.";
  return null;
}

export async function createStudent(d: StudentDraft): Promise<number> {
  const email = d.email.trim().toLowerCase();
  const name_ar = d.name_ar.trim();
  const major = await one<any>("select code, college_ar from majors where code=$1", [d.major_code]);
  const advisor = await one<{ id: number }>("select id from users where role='advisor' order by id limit 1");
  const ip = await clientIp();

  const u = await q<{ id: number }>(
    `insert into users (email, password_hash, name_ar, name_en, role, phone, status, created_ip)
     values ($1, null, $2, $3, 'student', $4, 'active', $5) returning id`,
    [email, name_ar, (d.name_en || name_ar).trim(), normalisePhone(d.phone), ip]
  );
  const id = u[0].id;

  await q(
    `insert into students (user_id, student_no, major_code, college, level, gpa, credits_done, max_credits,
       attendance_rate, skills, interests, free_slots, gender, enrolled_year, advisor_id,
       consent_wellbeing, consent_matching, is_new, status, roommate, accessibility)
     values ($1,$2,$3,$4,$5,0,0,18,1.0,'{}','{}','{}',$6,$7,$8,$9,true,$10,'active','{}','{}')`,
    [
      id,
      String(d.student_no).trim(),
      d.major_code,
      major?.college_ar || null,
      Number(d.level),
      d.gender,
      Number(d.enrolled_year) || new Date().getFullYear(),
      advisor?.id ?? null,
      !!d.consent_wellbeing,
      Number(d.level) <= 1,
    ]
  );

  for (const kind of ["terms", "privacy"]) {
    await q("insert into consents (user_id, kind, granted, version, ip) values ($1,$2,true,$3,$4)", [id, kind, PRIVACY_VERSION, ip]);
  }
  if (d.consent_wellbeing)
    await q("insert into consents (user_id, kind, granted, version, ip) values ($1,'wellbeing_share',true,$2,$3)", [id, PRIVACY_VERSION, ip]);

  return id;
}

export async function validateOrg(d: Partial<OrgDraft>): Promise<string | null> {
  const email = String(d.email || "").trim().toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(email)) return "البريد الإلكتروني غير صحيح.";
  if (await one("select 1 from users where lower(email)=$1", [email])) return "هذا البريد مسجّل بالفعل.";
  if (String(d.org_name || "").trim().length < 2) return "اكتب اسم المنشأة.";
  if (!ORG_SIZES.some((s) => s.id === d.size_class)) return "اختر حجم المنشأة.";
  if (d.cr_number && !/^\d{10}$/.test(String(d.cr_number).trim())) return "السجل التجاري يتكوّن من ١٠ أرقام.";
  if (String(d.contact_name || "").trim().length < 3) return "اكتب اسم مسؤول التواصل.";
  if (!SAUDI_PHONE.test(String(d.contact_phone || "").replace(/[\s-]/g, ""))) return "رقم جوال مسؤول التواصل غير صحيح.";
  if (!d.accept_terms) return "يجب الموافقة على الشروط وسياسة الخصوصية.";
  return null;
}

export async function createOrg(d: OrgDraft): Promise<number> {
  const email = d.email.trim().toLowerCase();
  const name = d.org_name.trim();
  const ip = await clientIp();
  const u = await q<{ id: number }>(
    `insert into users (email, password_hash, name_ar, name_en, role, phone, status, created_ip)
     values ($1, null, $2, $2, 'company', $3, 'pending', $4) returning id`,
    [email, name, normalisePhone(d.contact_phone), ip]
  );
  const id = u[0].id;
  await q(
    `insert into organizations (user_id, name, cr_number, size_class, sector, city, website, contact_name, contact_phone, status)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9,'pending')`,
    [
      id, name, d.cr_number?.trim() || null, d.size_class, d.sector?.trim() || null,
      d.city?.trim() || null, d.website?.trim() || null, d.contact_name.trim(), normalisePhone(d.contact_phone),
    ]
  );
  for (const kind of ["terms", "privacy"]) {
    await q("insert into consents (user_id, kind, granted, version, ip) values ($1,$2,true,$3,$4)", [id, kind, PRIVACY_VERSION, ip]);
  }
  return id;
}
