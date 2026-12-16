import { requireUser } from "@/lib/auth";
import { getT } from "@/lib/i18n";
import { q } from "@/lib/db";
import { PageHeader, Card, Stat } from "@/components/ui";
import { PostOpportunity, ApplicantRow } from "./client";

export default async function Partners() {
  const u = await requireUser(["company"]);
  const { t, lang } = await getT();
  const opps = await q<any>("select o.*, (select count(*)::int from applications a where a.opportunity_id=o.id) as n from opportunities o where o.company_id=$1 or $2 order by o.created_at desc", [u.id, u.role === "admin"]);
  const apps = await q<any>(
    `select a.*, o.title, us.name_ar, us.name_en, us.email, st.major_code, st.gpa::float as gpa, st.credits_done, st.skills, (c.data is not null and (c.data->>'public')::boolean) as has_portfolio
     from applications a join opportunities o on o.id=a.opportunity_id join users us on us.id=a.student_id join students st on st.user_id=a.student_id
     left join cvs c on c.student_id=a.student_id
     where o.company_id=$1 or $2 order by a.match desc`,
    [u.id, u.role === "admin"]
  );
  return (
    <>
      <PageHeader tag={t("بوابة جهات التدريب والتوظيف", "Employer portal")} title={lang === "ar" ? u.name_ar : u.name_en} subtitle={t("انشر فرص التدريب التعاوني والصيفي، وسيصل إشعار تلقائي للطلاب المطابقين بنسبة ٧٥٪ فأكثر.", "Post co-op and summer opportunities; students matching 75%+ are notified automatically.")} />
      <div className="grid gap-3 grid-cols-3 mb-6">
        <Stat label={t("الفرص المنشورة", "Posted")} value={opps.length} />
        <Stat label={t("المتقدمون", "Applicants")} value={apps.length} />
        <Stat label={t("متوسط التطابق", "Avg match")} value={apps.length ? `${Math.round(apps.reduce((a, x) => a + (x.match || 0), 0) / apps.length)}%` : "—"} />
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <PostOpportunity />
        <div className="lg:col-span-2 space-y-4">
          <Card title={t("المتقدمون (مرتبون حسب التطابق)", "Applicants (by match)")}>
            <div className="overflow-x-auto">
              <table className="table">
                <thead><tr><th>{t("الطالب", "Student")}</th><th>{t("الفرصة", "Opportunity")}</th><th>{t("التطابق", "Match")}</th><th>{t("الحالة", "Status")}</th></tr></thead>
                <tbody>{apps.map((a) => <ApplicantRow key={a.id} a={{ ...a, display: lang === "ar" ? a.name_ar : a.name_en }} />)}</tbody>
              </table>
            </div>
          </Card>
          <Card title={t("فرصي", "My postings")}>
            <ul className="divide-y divide-line text-sm">{opps.map((o) => <li key={o.id} className="py-2 flex justify-between"><span><b>{o.title}</b> · {o.kind} · {o.city}</span><span className="text-muted">{o.n} {t("متقدم", "applicants")} · {String(o.deadline).slice(0, 10)}</span></li>)}</ul>
          </Card>
        </div>
      </div>
    </>
  );
}
