import { requireUser } from "@/lib/auth";
import { getT } from "@/lib/i18n";
import { q } from "@/lib/db";
import { CURRENT_TERM } from "@/lib/seed";
import { minToTime, DAY_AR, DAY_EN } from "@/lib/text";
import { PageHeader, Card, Stat, Badge, Empty } from "@/components/ui";
import { RosterRow, SectionPicker } from "./client";
import Link from "next/link";

export default async function Faculty({ searchParams }: { searchParams: Promise<{ s?: string }> }) {
  const u = await requireUser(["faculty"]);
  const { t, lang } = await getT();
  const sp = await searchParams;
  const sections = await q<any>(
    `select s.id, s.course_code, s.section_no, s.days, s.start_min, s.end_min, c.name_ar, c.name_en,
            r.room_no, b.code as building_code,
            (select count(*)::int from enrollments e where e.section_id=s.id and e.status='in_progress') as students
     from sections s join courses c on c.code=s.course_code
     left join rooms r on r.id=s.room_id left join buildings b on b.id=r.building_id
     where (s.instructor_id=$1 or $2) and s.term=$3 order by s.course_code`,
    [u.id, u.role === "admin", CURRENT_TERM]
  );
  const current = sections.find((s: any) => String(s.id) === sp.s) || sections[0];
  const roster = current
    ? await q<any>(
        `select e.id as enrollment_id, e.absences, e.grade, us.id as student_id, us.name_ar, us.name_en,
                st.student_no, st.gpa::float as gpa, st.level, st.major_code
         from enrollments e join users us on us.id=e.student_id join students st on st.user_id=us.id
         where e.section_id=$1 and e.status='in_progress' order by st.gpa asc`,
        [current.id]
      )
    : [];
  const atRisk = roster.filter((r: any) => r.absences >= 6 || r.gpa < 2.2);
  const avgAbs = roster.length ? Math.round((roster.reduce((a: number, r: any) => a + r.absences, 0) / roster.length) * 10) / 10 : 0;
  const nm = (x: any) => (lang === "ar" ? x.name_ar : x.name_en);

  return (
    <>
      <PageHeader
        tag={t("عضو هيئة التدريس", "Faculty")}
        title={t("شعبي وطلابي", "My sections & students")}
        subtitle={t("رصد الحضور والتقدير الحالي، وتنبيه المرشد الأكاديمي مبكرًا عن أي طالب يحتاج متابعة.", "Record attendance and current grades, and flag students who need follow-up early.")}
      >
        <Link href="/admin/materials" className="btn-ghost">{t("رفع مناهج مقرراتي", "Upload my course material")}</Link>
      </PageHeader>

      {sections.length === 0 ? (
        <Empty>{t("لا توجد شعب مسندة لك هذا الفصل.", "No sections assigned to you this term.")}</Empty>
      ) : (
        <>
          <div className="grid gap-3 grid-cols-2 lg:grid-cols-4 mb-6">
            <Stat label={t("شعبي هذا الفصل", "My sections")} value={sections.length} />
            <Stat label={t("طلاب الشعبة الحالية", "Students in section")} value={roster.length} />
            <Stat label={t("متوسط الغياب", "Average absences")} value={avgAbs} tone={avgAbs >= 5 ? "warn" : "default"} />
            <Stat label={t("يحتاجون متابعة", "Need follow-up")} value={atRisk.length} tone={atRisk.length ? "bad" : "good"} />
          </div>

          <SectionPicker
            sections={sections.map((s: any) => ({
              id: s.id,
              label: `${s.course_code}-${s.section_no} · ${nm(s)}`,
              meta: `${s.days.map((d: string) => (lang === "ar" ? DAY_AR : DAY_EN)[d]).join("، ")} · ${minToTime(s.start_min)}–${minToTime(s.end_min)} · ${s.building_code}-${s.room_no} · ${s.students} ${t("طالبًا", "students")}`,
            }))}
            current={current.id}
          />

          <Card className="mt-4" title={t(`كشف الشعبة ${current.course_code}-${current.section_no}`, `Roster ${current.course_code}-${current.section_no}`)}>
            <p className="mb-3 text-xs text-muted">{t("الغياب من أصل ٣٠ محاضرة. يُحدَّث حضور الطالب في مؤشر التعثر فور الحفظ، ويراه المرشد الأكاديمي.", "Absences out of 30 sessions. Saving updates the student's attendance in the risk indicator, visible to their advisor.")}</p>
            <div className="overflow-x-auto">
              <table className="table">
                <thead>
                  <tr>
                    <th>{t("الطالب", "Student")}</th>
                    <th>{t("المعدل", "GPA")}</th>
                    <th>{t("الغياب", "Absences")}</th>
                    <th>{t("التقدير الحالي", "Current grade")}</th>
                    <th>{t("متابعة", "Follow-up")}</th>
                  </tr>
                </thead>
                <tbody>
                  {roster.map((r: any) => (
                    <RosterRow
                      key={r.enrollment_id}
                      r={{ ...r, display: nm(r), course: `${current.course_code}-${current.section_no}` }}
                    />
                  ))}
                </tbody>
              </table>
            </div>
            {roster.length === 0 && <Empty>{t("لا طلاب مسجلون في هذه الشعبة.", "No students enrolled.")}</Empty>}
          </Card>

          {atRisk.length > 0 && (
            <Card className="mt-4" title={t("طلاب يحتاجون متابعة", "Students needing follow-up")}>
              <ul className="text-sm space-y-1">
                {atRisk.map((r: any) => (
                  <li key={r.enrollment_id} className="flex flex-wrap items-center gap-2">
                    <b>{nm(r)}</b>
                    <span className="text-xs text-muted">{r.student_no}</span>
                    {r.absences >= 6 && <Badge tone="red">{t(`${r.absences} غياب`, `${r.absences} absences`)}</Badge>}
                    {r.gpa < 2.2 && <Badge tone="amber">{t(`معدل ${r.gpa}`, `GPA ${r.gpa}`)}</Badge>}
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </>
      )}
    </>
  );
}
