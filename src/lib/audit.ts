// Who did what, when, from where. Never stores counselling or medical content —
// only that an action of that type happened.
import { q } from "./db";
import { clientIp, userAgent } from "./guard";

export interface Actor {
  id?: number | null;
  email?: string | null;
  role?: string | null;
}

export async function audit(
  actor: Actor | null,
  action: string,
  opts: { entity?: string; entityId?: string | number; meta?: Record<string, unknown> } = {}
) {
  try {
    await q(
      `insert into audit_log (actor_id, actor_email, actor_role, action, entity, entity_id, meta, ip, user_agent)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
      [
        actor?.id ?? null,
        actor?.email ?? null,
        actor?.role ?? null,
        action,
        opts.entity ?? null,
        opts.entityId != null ? String(opts.entityId) : null,
        JSON.stringify(opts.meta ?? {}),
        await clientIp(),
        await userAgent(),
      ]
    );
  } catch (e) {
    console.error("[audit]", (e as Error).message);
  }
}

/** Human labels for the admin screen. */
export const AUDIT_LABELS: Record<string, [string, string]> = {
  "auth.code_requested": ["طلب رمز دخول", "Sign-in code requested"],
  "auth.login": ["تسجيل دخول", "Signed in"],
  "auth.login_failed": ["محاولة دخول فاشلة", "Failed sign-in"],
  "auth.logout": ["تسجيل خروج", "Signed out"],
  "auth.register": ["إنشاء حساب طالب", "Student registered"],
  "auth.register_org": ["طلب تسجيل منشأة", "Organization applied"],
  "admin.user_created": ["إضافة مستخدم", "User created"],
  "admin.roles_changed": ["تعديل الأدوار", "Roles changed"],
  "admin.org_reviewed": ["مراجعة منشأة", "Organization reviewed"],
  "admin.user_suspended": ["إيقاف حساب", "Account suspended"],
  "account.deleted": ["حذف حساب وبياناته", "Account deleted"],
  "consent.granted": ["منح موافقة", "Consent granted"],
  "consent.withdrawn": ["سحب موافقة", "Consent withdrawn"],
  "clinic.booked": ["حجز موعد عيادة", "Clinic appointment booked"],
  "clinic.cancelled": ["إلغاء موعد", "Appointment cancelled"],
  "faculty.grade_changed": ["تعديل درجة", "Grade changed"],
  "faculty.attendance_changed": ["تعديل غياب", "Attendance changed"],
  "faculty.flagged": ["رفع ملاحظة عن طالب", "Student flagged"],
  "assistant.query": ["سؤال للمساعد الذكي", "Assistant query"],
  "opportunity.applied": ["تقديم على فرصة", "Applied to opportunity"],
  "library.reserved": ["حجز كتاب", "Book reserved"],
};
