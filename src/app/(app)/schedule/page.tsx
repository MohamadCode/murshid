import { requireUser } from "@/lib/auth";
import { getT } from "@/lib/i18n";
import { q } from "@/lib/db";
import { getStudent, recommendCourses } from "@/lib/academics";
import { viewStudent } from "@/lib/viewer";
import { NEXT_TERM } from "@/lib/seed";
import { PageHeader } from "@/components/ui";
import { Planner } from "./planner";

export default async function SchedulePage({ searchParams }: { searchParams: Promise<{ courses?: string }> }) {
  const u = await requireUser(["student"]);
  const { t } = await getT();
  const sp = await searchParams;
  const s = await viewStudent(u);
  const rec = await recommendCourses(s);
  const offered = await q<any>(
    `select c.code, c.name_ar, c.name_en, c.credits, count(s.id)::int as sections, sum(greatest(s.capacity - s.enrolled,0))::int as seats
     from sections s join courses c on c.code=s.course_code where s.term=$1 group by c.code order by c.code`,
    [NEXT_TERM]
  );
  const initial = sp.courses ? sp.courses.split(",") : rec.list.map((r) => r.code).filter((c) => offered.some((o: any) => o.code === c));
  return (
    <>
      <PageHeader tag={t("التسجيل والجدول", "Registration & timetable")} title={t("الجدول الدراسي", "Timetable")} subtitle={t(`اختر المواد التي تريدها للفصل القادم (${NEXT_TERM})، ويبحث النظام في كل الشعب ويعطيك أفضل الجداول الخالية من التعارض.`, `Pick the courses you want for ${NEXT_TERM}; the solver searches every section and returns the best clash-free timetables.`)} />
      <Planner offered={offered} initial={initial} recommended={rec.list.map((r) => r.code)} />
    </>
  );
}
