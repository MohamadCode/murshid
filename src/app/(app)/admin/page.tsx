import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { getT } from "@/lib/i18n";
import { q } from "@/lib/db";
import { getStudent, computeRisk } from "@/lib/academics";
import { aiEnabled, MODEL } from "@/lib/claude";
import { PageHeader, Card, Stat, Badge, LinkCard } from "@/components/ui";

export default async function Admin() {
  await requireUser(["admin"]);
  const { t } = await getT();
  const [[c]] = await Promise.all([
    q<any>(`select (select count(*)::int from students) as students,
      (select count(*)::int from users where role<>'student') as staff,
      (select coalesce(sum(count),0)::int from ai_usage where day=current_date) as ai_today,
      (select coalesce(sum(count),0)::int from ai_usage) as ai_total,
      (select count(*)::int from appointments) as appts,
      (select count(*)::int from loans where created_at > now() - interval '30 days') as loans,
      (select count(*)::int from applications) as apps,
      (select count(*)::int from incidents) as incidents,
      (select count(*)::int from wellbeing_alerts) as alerts,
      (select count(*)::int from accommodation_requests) as acc,
      (select count(*)::int from materials) as materials,
      (select coalesce(sum(pages),0)::int from materials) as pages,
      (select count(*)::int from study_groups) as groups`),
  ]);
  const ids = await q<{ user_id: number }>("select user_id from students");
  const dist = { low: 0, medium: 0, high: 0 };
  for (const { user_id } of ids) dist[(await computeRisk((await getStudent(user_id))!)).level]++;
  const emergency = await q<any>("select a.*, u.name_ar from scholarship_apps a join users u on u.id=a.student_id where a.kind='emergency' order by a.created_at desc limit 5");
  const total = ids.length || 1;
  return (
    <>
      <PageHeader tag={t("الإدارة العامة", "Administration")} title={t("لوحة الإدارة والمؤشرات", "Administration & analytics")} subtitle={t("مؤشرات استخدام المنصة وأثرها على رحلة الطالب (بيانات مجمّعة وغير معرّفة).", "Platform usage and impact on the student journey (aggregated, de-identified).")}>
        <Badge tone={aiEnabled() ? "green" : "amber"}>{aiEnabled() ? t("خدمة المساعد مفعّلة", "Assistant service active") : t("خدمة المساعد غير مفعّلة", "Assistant service inactive")}</Badge>
      </PageHeader>
      <div className="grid gap-3 grid-cols-2 md:grid-cols-4 mb-6">
        <Stat label={t("الطلاب", "Students")} value={c.students} />
        <Stat label={t("أسئلة الذكاء الاصطناعي اليوم", "AI requests today")} value={c.ai_today} hint={t(`الإجمالي ${c.ai_total}`, `Total ${c.ai_total}`)} />
        <Stat label={t("مواعيد إرشاد/دعم", "Appointments")} value={c.appts} />
        <Stat label={t("صفحات المناهج المفهرسة", "Indexed material pages")} value={c.pages} hint={t(`${c.materials} ملف`, `${c.materials} files`)} />
        <Stat label={t("إعارات المكتبة (٣٠ يوم)", "Library loans (30d)")} value={c.loans} />
        <Stat label={t("طلبات تدريب/فرص", "Opportunity applications")} value={c.apps} />
        <Stat label={t("تنبيهات العافية", "Wellbeing alerts")} value={c.alerts}  />
        <Stat label={t("بلاغات السلامة", "Safety incidents")} value={c.incidents} />
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <Card title={t("توزيع مؤشر التعثر", "Risk distribution")}>
          {(["high", "medium", "low"] as const).map((k) => (
            <div key={k} className="mb-2">
              <div className="flex justify-between text-sm"><span>{k === "high" ? t("مرتفع", "High") : k === "medium" ? t("متوسط", "Medium") : t("منخفض", "Low")}</span><span>{dist[k]}</span></div>
              <div className="h-3 rounded bg-gray-100"><div className={`h-3 rounded ${k === "high" ? "bg-red-500" : k === "medium" ? "bg-amber-400" : "bg-green-500"}`} style={{ width: `${(dist[k] / total) * 100}%` }} /></div>
            </div>
          ))}
          <p className="text-xs text-muted mt-2">{t(`${Math.round(((dist.high + dist.medium) / total) * 100)}٪ من الطلاب يحتاجون تدخلًا مبكرًا.`, `${Math.round(((dist.high + dist.medium) / total) * 100)}% need early intervention.`)}</p>
        </Card>
        <Card title={t("طلبات الإعانة الطارئة", "Emergency aid requests")}>
          {emergency.length === 0 ? <p className="text-sm text-muted">—</p> : <ul className="text-sm space-y-2">{emergency.map((e) => <li key={e.id}><b>{e.name_ar}</b><div className="text-xs text-muted">{e.details}</div></li>)}</ul>}
        </Card>
        <Card title={t("مؤشرات إضافية", "More")}>
          <ul className="text-sm space-y-1">
            <li> {t("مجموعات مذاكرة", "Study groups")}: {c.groups}</li>
            <li> {t("طلبات تسهيلات", "Accommodation requests")}: {c.acc}</li>
            <li> {t("حسابات الطاقم", "Staff accounts")}: {c.staff}</li>
          </ul>
        </Card>
      </div>
      <div className="mt-6 grid gap-3 grid-cols-2 md:grid-cols-4">
        <LinkCard href="/admin/materials" icon="folder" title={t("مناهج المقررات", "Course materials")} desc={t("رفع وفهرسة ملفات المناهج", "Upload & index materials")} />
        <LinkCard href="/scholarships" icon="money" title={t("المنح", "Scholarships")} desc={t("إضافة المنح والطلبات", "Add & review")} />
        <LinkCard href="/advisor" icon="compass" title={t("متابعة الطلاب", "Advisees")} desc={t("كل الطلاب", "All students")} />
        <LinkCard href="/security" icon="shield" title={t("مركز الأمن", "Security")} desc={t("البلاغات والأجهزة", "Incidents & devices")} />
      </div>
      <p className="mt-6 text-xs text-muted"><Link href="/api/health-check" className="text-brand">/api/health-check</Link></p>
    </>
  );
}
