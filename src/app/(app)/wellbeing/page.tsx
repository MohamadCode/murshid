import { When } from "@/components/when";
import { requireUser } from "@/lib/auth";
import { getT } from "@/lib/i18n";
import { q } from "@/lib/db";
import { getStudent } from "@/lib/academics";
import { viewStudent } from "@/lib/viewer";
import { wellbeingSignals } from "@/lib/services";
import { PageHeader, Card, Badge } from "@/components/ui";
import { Breathing, SupportForm, CompanionChat } from "./client";
import Link from "next/link";

export default async function Wellbeing() {
  const u = await requireUser(["student"]);
  const { t, lang } = await getT();
  const s = await viewStudent(u);
  const sig = await wellbeingSignals(u.id);
  const appts = await q<any>("select a.*, us.name_ar, us.name_en from appointments a left join users us on us.id=a.staff_id where a.student_id=$1 order by starts_at desc limit 5", [u.id]);
  return (
    <>
      <PageHeader tag={t("الدعم الطلابي", "Student support")} title={t("العافية والدعم الطلابي", "Wellbeing & student support")} subtitle={t("مساحة آمنة للدعم اليومي. المساعد لا يشخّص ولا يعالج، بل يدعمك ويربطك بالمختصين عند الحاجة.", "A safe space for daily support. The companion does not diagnose or treat — it supports you and connects you with specialists.")}>
        <a href="tel:911" className="btn-primary !bg-red-600">{t("طوارئ 911", "Emergency 911")}</a>
      </PageHeader>
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          {sig.level > 0 && (
            <Card title={t("الإنذار المبكر", "Early warning")}>
              <div className={`rounded-xl p-3 text-sm ${sig.level >= 2 ? "bg-amber-50 text-amber-900" : "bg-blue-50 text-blue-900"}`}>
                <b>{t("رصدنا المؤشرات التالية:", "We noticed:")}</b> {sig.reasons.map((r) => t(r.ar, r.en)).join(" · ")}
                <div className="mt-1">
                  {sig.level >= 2
                    ? t("ننصحك بالتحدث مع مختص. يمكنك طلب موعد من الأسفل.", "We recommend talking to a specialist — request an appointment below.")
                    : t("خُذ فترات راحة قصيرة، ولا تتردد في طلب الدعم.", "Take short breaks, and ask for support whenever you need it.")}
                </div>
              </div>
            </Card>
          )}
          <Card title={t("تحدث مع رفيق العافية", "Talk to the companion")}>
            <CompanionChat />
          </Card>
        </div>
        <div className="space-y-4">
          <Breathing />
          <SupportForm />
          <Card title={t("مواعيدي", "My appointments")}>
            {appts.length === 0 ? <p className="text-sm text-muted">{t("لا مواعيد.", "No appointments.")}</p> : (
              <ul className="space-y-2 text-sm">{appts.map((a) => <li key={a.id}><Badge tone={a.status === "confirmed" ? "green" : "amber"}>{a.status}</Badge> <When iso={a.starts_at} /><div className="text-xs text-muted">{lang === "ar" ? a.name_ar : a.name_en}</div></li>)}</ul>
            )}
          </Card>
          <Card title={t("خصوصيتك", "Your privacy")}>
            <p className="text-sm">{s.consent_wellbeing ? t("وافقت على مشاركة مؤشرات الإنذار المبكر مع مركز الإرشاد النفسي فقط.", "You agreed to share early-warning signals with the counseling center only.") : t("لم توافق على مشاركة المؤشرات؛ لن يرى الطاقم إلا ما ترسله بنفسك.", "Signals are not shared; staff only see what you send.")}</p>
            <Link href="/profile" className="text-xs text-brand">{t("تعديل الموافقات", "Manage consent")}</Link>
          </Card>
        </div>
      </div>
    </>
  );
}
