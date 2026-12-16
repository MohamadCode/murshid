import { requireUser } from "@/lib/auth";
import { getT } from "@/lib/i18n";
import { q } from "@/lib/db";
import { viewStudent, viewedStudentId } from "@/lib/viewer";
import { PageHeader, Card, Notice } from "@/components/ui";
import { PLAN } from "@/lib/curriculum";
import { StudentEditor } from "./editor";

export const dynamic = "force-dynamic";

export default async function AdminStudentPage() {
  const u = await requireUser(["admin", "advisor"]);
  const { t, lang } = await getT();
  const s = await viewStudent(u);
  const id = (await viewedStudentId(u)) ?? s.user_id;

  const rows = await q<any>(
    `select e.id, e.course_code, e.term, e.grade, e.status,
            c.name_ar, c.name_en, coalesce(c.credits,3) as credits
       from enrollments e left join courses c on c.code = e.course_code
      where e.student_id = $1
      order by e.term nulls last, e.course_code`,
    [id]
  );
  const acts = await q<{ activities: any }>("select activities from students where user_id=$1", [id]);

  return (
    <>
      <PageHeader
        tag={t("إدارة النظام", "Administration")}
        title={t("تحرير سجل الطالب", "Edit student record")}
        subtitle={t("المعدل التراكمي والساعات المنجزة يُحسبان تلقائيًا من المقررات المسجّلة أدناه، فلا يمكن أن تتعارض الأرقام مع السجل.", "GPA and earned credits are recomputed from the transcript below, so the numbers can never contradict the record."
        )}
      />

      <div className="mb-4">
        <Notice tone="info" icon="user" title={`${lang === "ar" ? s.name_ar : s.name_en} · ${s.student_no}`}>
          {t("غيّر الطالب المعروض من الشريط الأزرق أعلى الصفحة.", "Switch the student from the blue bar at the top of the page."
          )}
        </Notice>
      </div>

      <StudentEditor
        studentId={id}
        profile={{
          level: s.level, max_credits: s.max_credits, attendance_rate: s.attendance_rate,
          warnings: s.warnings, career_goal: s.career_goal || "", skills: s.skills || [],
          prev_gpa: s.prev_gpa ?? "", financial_need: !!(s as any).financial_need,
          accessibility: (s as any).accessibility || {},
        }}
        gpa={s.gpa}
        credits={s.credits_done}
        rows={rows.map((r) => ({
          id: r.id, course_code: r.course_code, term: r.term || "", grade: r.grade || "",
          status: r.status, name: lang === "ar" ? r.name_ar : r.name_en, credits: r.credits,
        }))}
        activities={Array.isArray(acts[0]?.activities) ? acts[0].activities : []}
        courses={PLAN.map((c) => ({ code: c.code, name: lang === "ar" ? c.name_ar : c.name_en, level: c.level }))}
      />

      <Card className="mt-4" title={t("كيف تُحسب الأرقام", "How the numbers are derived")}>
        <ul className="list-disc space-y-1 ps-5 text-sm text-muted">
          <li>{t("المعدل = مجموع (نقاط التقدير × ساعات المقرر) ÷ مجموع الساعات المُقيَّمة.", "GPA = Σ(grade points × credits) ÷ Σ graded credits.")}</li>
          <li>{t("الساعات المنجزة = ساعات المقررات المجتازة فقط (الراسب لا يُحتسب).", "Earned credits count passed courses only.")}</li>
          <li>{t("المقرر «مسجَّل حاليًا» لا يدخل في الحساب حتى يُرصد له تقدير.", "An in-progress course is excluded until it is graded.")}</li>
        </ul>
      </Card>
    </>
  );
}
