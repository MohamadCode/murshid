import { requireUser } from "@/lib/auth";
import { getT } from "@/lib/i18n";
import { q } from "@/lib/db";
import { getStudent, computeRisk } from "@/lib/academics";
import { PageHeader, Card, Stat, Badge, riskTone } from "@/components/ui";
import { AdviseeRow, AdvisorAppt } from "./client";

export default async function AdvisorPage({ searchParams }: { searchParams: Promise<{ f?: string }> }) {
  const u = await requireUser(["advisor"]);
  const { t, lang } = await getT();
  const { f } = await searchParams;
  const ids = await q<{ user_id: number }>("select user_id from students where advisor_id=$1 or $2", [u.id, u.role === "admin"]);
  const rows: { s: NonNullable<Awaited<ReturnType<typeof getStudent>>>; risk: Awaited<ReturnType<typeof computeRisk>> }[] = [];
  for (const { user_id } of ids) {
    const s = (await getStudent(user_id))!;
    rows.push({ s, risk: await computeRisk(s) });
  }
  rows.sort((a, b) => b.risk.score - a.risk.score);
  const shown = f ? rows.filter((r) => r.risk.level === f) : rows;
  const count = (l: string) => rows.filter((r) => r.risk.level === l).length;
  const appts = await q<any>("select a.*, us.name_ar, us.name_en from appointments a join users us on us.id=a.student_id where a.kind='advising' and (a.staff_id=$1 or $2) order by a.starts_at", [u.id, u.role === "admin"]);
  return (
    <>
      <PageHeader tag={t("لوحة المرشد الأكاديمي", "Advisor console")} title={t("متابعة الطلاب والإنذار المبكر", "Advisees & early warning")} subtitle={t("الطلاب مرتبون حسب مؤشر خطر التعثر مع أسباب واضحة لكل حالة.", "Students ranked by risk score with explainable factors.")} />
      <div className="grid gap-3 grid-cols-2 lg:grid-cols-4 mb-6">
        <Stat label={t("إجمالي الطلاب", "Advisees")} value={rows.length} />
        <Stat label={t("خطر مرتفع", "High risk")} value={count("high")} tone="bad" />
        <Stat label={t("خطر متوسط", "Medium risk")} value={count("medium")} tone="warn" />
        <Stat label={t("طلبات مواعيد", "Appointment requests")} value={appts.filter((a) => a.status === "requested").length} />
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2" title={t("الطلاب", "Students")} action={
          <div className="flex gap-1 text-xs">
            {[["", t("الكل", "All")], ["high", t("مرتفع", "High")], ["medium", t("متوسط", "Medium")], ["low", t("منخفض", "Low")]].map(([k, l]) => (
              <a key={k} href={k ? `?f=${k}` : "?"} className={`chip ${f === k || (!f && !k) ? "bg-ink text-paper" : "bg-gray-100"}`}>{l}</a>
            ))}
          </div>
        }>
          <div className="overflow-x-auto">
            <table className="table">
              <thead><tr><th>{t("الطالب", "Student")}</th><th>{t("المعدل", "GPA")}</th><th>{t("الحضور", "Att.")}</th><th>{t("الخطر", "Risk")}</th><th></th></tr></thead>
              <tbody>
                {shown.map(({ s, risk }) => (
                  <AdviseeRow key={s.user_id} s={{ id: s.user_id, name: lang === "ar" ? s.name_ar : s.name_en, no: s.student_no, major: s.major_code, level: s.level, gpa: s.gpa, prev: s.prev_gpa, att: s.attendance_rate }} risk={{ ...risk, tone: riskTone(risk.level), factors: risk.factors.map((x) => t(x.ar, x.en)) }} />
                ))}
              </tbody>
            </table>
          </div>
        </Card>
        <Card title={t("مواعيد الإرشاد", "Advising appointments")}>
          <ul className="space-y-2">{appts.map((a) => <AdvisorAppt key={a.id} a={{ ...a, display: lang === "ar" ? a.name_ar : a.name_en }} />)}</ul>
          {!appts.length && <p className="text-sm text-muted">—</p>}
          <div className="mt-4 rounded-lg bg-paper p-3 text-xs text-muted">
            <Badge tone="red">{t("مرتفع ≥ ٦٠", "High ≥ 60")}</Badge> <Badge tone="amber">{t("متوسط ≥ ٣٠", "Medium ≥ 30")}</Badge>
            <p className="mt-1">{t("العوامل: المعدل واتجاهه، الرسوب، الحضور، الإنذارات، تقديرات D.", "Factors: GPA & trend, failures, attendance, warnings, D grades.")}</p>
          </div>
        </Card>
      </div>
    </>
  );
}
