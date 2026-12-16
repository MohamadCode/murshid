import { requireUser } from "@/lib/auth";
import { getT } from "@/lib/i18n";
import { q } from "@/lib/db";
import { PageHeader } from "@/components/ui";
import { PLAN, LEVELS, LEVEL_LABELS, TOTAL_CREDITS, SUMMER_MAX_COURSES, SUMMER_MAX_CREDITS } from "@/lib/curriculum";
import { PlanBoard } from "./board";

export const dynamic = "force-dynamic";

export default async function PlanPage() {
  const u = await requireUser();
  const { t, lang } = await getT();

  const rows = await q<{ course_code: string; status: string; grade: string | null }>(
    "select course_code, status, grade from enrollments where student_id=$1",
    [u.id]
  );
  const passed = new Set(rows.filter((r) => r.status === "completed").map((r) => r.course_code));
  const inProgress = new Set(rows.filter((r) => r.status === "in_progress").map((r) => r.course_code));
  const failed = new Set(rows.filter((r) => r.status === "failed").map((r) => r.course_code));

  const levels = LEVELS.map((lv) => ({
    level: lv,
    label: LEVEL_LABELS[lv],
    courses: PLAN.filter((c) => c.level === lv).map((c) => ({
      code: c.code,
      name: lang === "ar" ? c.name_ar : c.name_en,
      name_other: lang === "ar" ? c.name_en : c.name_ar,
      credits: c.credits,
      prereqs: c.prereqs,
      summer: c.summer,
      coop: !!c.coop,
      review: c.review || null,
      state: passed.has(c.code)
        ? "passed"
        : inProgress.has(c.code)
        ? "current"
        : failed.has(c.code)
        ? "failed"
        : c.prereqs.every((p) => passed.has(p))
        ? "open"
        : "locked",
      missing: c.prereqs.filter((p) => !passed.has(p)),
    })),
  }));

  const doneCredits = PLAN.filter((c) => passed.has(c.code)).reduce((n, c) => n + c.credits, 0);

  return (
    <>
      <PageHeader
        tag={t("الخطة الدراسية", "Study plan")}
        title={t("المقررات والمتطلبات السابقة", "Courses and prerequisites")}
        subtitle={t("كل مستوى هو فصل دراسي. اعرف قبل التسجيل أي مقرر متاح لك الآن، وأي مقرر مقفل وما الذي يفتحه.", "Each level is one semester. See what you can register for now, what is locked, and what unlocks it."
        )}
      />
      <PlanBoard
        levels={levels}
        doneCredits={doneCredits}
        totalCredits={TOTAL_CREDITS}
        summerRule={t(
          `الفصل الصيفي: مقرر أو مقرران (حتى ${SUMMER_MAX_CREDITS} ساعات) بعد نهاية كل عام دراسي.`,
          `Summer term: ${SUMMER_MAX_COURSES} courses at most (${SUMMER_MAX_CREDITS} credit hours) after each academic year.`
        )}
      />
    </>
  );
}
