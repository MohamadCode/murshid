import { requireUser } from "@/lib/auth";
import { getT } from "@/lib/i18n";
import { q } from "@/lib/db";
import { PageHeader } from "@/components/ui";
import { StudyClient } from "./client";
import { aiEnabled, MODEL } from "@/lib/claude";

export default async function Study() {
  const u = await requireUser(["student"]);
  const { t } = await getT();
  const courses = await q<any>(
    `select m.course_code, coalesce(c.name_ar, 'ملفاتي') as name_ar, coalesce(c.name_en, 'My files') as name_en, count(*)::int as files, sum(m.pages)::int as pages
     from materials m left join courses c on c.code=m.course_code where m.course_code not like 'MY-%' or m.course_code=$1 group by m.course_code, c.name_ar, c.name_en order by m.course_code`,
    [`MY-${u.id}`]
  );
  const mine = await q<any>("select course_code from enrollments where student_id=$1 and status='in_progress'", [u.id]);
  return (
    <>
      <PageHeader tag={t("الدعم الدراسي", "Academic support")} title={t("شرح المقررات والمذاكرة", "Course explainer")} subtitle={t("اشرح لي الشرائح والمنهج بأسلوب مبسّط مع ذكر رقم الصفحة، ولخّص، واختبرني، وأنشئ بطاقات مراجعة.", "Explain slides and course material simply with page citations; summarize, quiz me and make flashcards.")} />
      {!aiEnabled() && <div className="mb-4 rounded-xl bg-amber-50 p-3 text-sm text-amber-900">{t("وضع العرض: البحث في المنهج يعمل، والشرح الكامل يحتاج تفعيل الخدمة.", "Preview: search works; full explanations need the service enabled.")}</div>}
      <StudyClient courses={courses} myCourses={mine.map((m) => m.course_code)} />
    </>
  );
}
