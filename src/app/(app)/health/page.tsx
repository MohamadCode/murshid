import { requireUser } from "@/lib/auth";
import { getT } from "@/lib/i18n";
import { q } from "@/lib/db";
import { PageHeader, Card, Stat, Badge } from "@/components/ui";
import { AlertRow, ApptRow } from "./client";

export default async function Health() {
  const u = await requireUser(["counselor"]);
  const { t, lang } = await getT();
  const alerts = await q<any>(
    `select a.*, us.name_ar, us.name_en, st.student_no, st.gpa::float as gpa, st.major_code
     from wellbeing_alerts a join users us on us.id=a.student_id join students st on st.user_id=a.student_id
     where a.shared order by (a.status='closed'), a.level desc, a.created_at desc limit 50`
  );
  const appts = await q<any>(
    `select a.*, us.name_ar, us.name_en from appointments a join users us on us.id=a.student_id
     where a.kind in ('counseling','health') and (a.staff_id=$1 or a.staff_id is null or $2) order by a.starts_at`,
    [u.id, u.role === "admin"]
  );
  const [stats] = await q<any>(
    `select (select count(*)::int from wellbeing_alerts where status<>'closed') as open,
            (select count(*)::int from wellbeing_alerts where level=3 and status<>'closed') as urgent,
            (select count(*)::int from appointments where status='requested') as pending`
  );
  return (
    <>
      <PageHeader tag={t("صفحة الطاقم الطبي والنفسي", "Health & counseling staff")} title={t("المتابعة الصحية والنفسية", "Health & counselling follow-up")} subtitle={t("تظهر فقط التنبيهات التي وافق الطالب على مشاركتها أو أرسلها بنفسه. الطلبات المجهولة لا تُظهر الاسم.", "Only alerts the student consented to share or sent themselves are shown. Anonymous requests hide identity.")} />
      <div className="grid gap-3 grid-cols-2 lg:grid-cols-4 mb-6">
        <Stat label={t("تنبيهات مفتوحة", "Open alerts")} value={stats.open} />
        <Stat label={t("حالات عاجلة", "Urgent")} value={stats.urgent} tone={stats.urgent ? "bad" : "good"} />
        
        <Stat label={t("متوسط الضغط (١٤ يوم)", "Avg stress (14d)")} value={stats.stress ?? "—"} tone={stats.stress >= 3.5 ? "warn" : "default"} />
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2" title={t("التنبيهات", "Alerts")}>
          <div className="overflow-x-auto">
            <table className="table">
              <thead><tr><th>{t("المستوى", "Level")}</th><th>{t("الطالب", "Student")}</th><th>{t("السبب", "Reason")}</th><th>{t("الإجراء", "Action")}</th></tr></thead>
              <tbody>
                {alerts.map((a) => (
                  <AlertRow key={a.id} a={{ ...a, display: a.anonymous ? t("طالب مجهول الهوية", "Anonymous student") : `${lang === "ar" ? a.name_ar : a.name_en} · ${a.student_no}` }} />
                ))}
              </tbody>
            </table>
          </div>
        </Card>
        <div className="space-y-4">
          <Card title={t("المواعيد", "Appointments")}>
            <ul className="space-y-2">{appts.map((a) => <ApptRow key={a.id} a={{ ...a, display: lang === "ar" ? a.name_ar : a.name_en }} />)}</ul>
          </Card>
          <Card title={t("بروتوكول الحالات العاجلة", "Crisis protocol")}>
            <ol className="list-decimal ps-5 text-sm space-y-1">
              <li>{t("التواصل الهاتفي خلال ١٥ دقيقة.", "Call within 15 minutes.")}</li>
              <li>{t("تقييم الخطورة وفق دليل المركز.", "Risk assessment per center guidelines.")}</li>
              <li>{t("عند الخطر المباشر: الطوارئ 911 وأمن الجامعة.", "Immediate danger: 911 and campus security.")}</li>
              <li>{t("توثيق الإجراء وإغلاق التنبيه.", "Document and close the alert.")}</li>
            </ol>
            <div className="mt-2"><Badge tone="red">{t("المستوى ٣ = عاجل", "Level 3 = urgent")}</Badge></div>
          </Card>
        </div>
      </div>
    </>
  );
}
