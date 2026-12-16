import { requireUser } from "@/lib/auth";
import { viewStudent } from "@/lib/viewer";
import { getT } from "@/lib/i18n";
import { q } from "@/lib/db";
import { PageHeader, Card, Badge } from "@/components/ui";
import { A11ySettingsCard, AccommodationForm, ContentTool } from "./client";
import Link from "next/link";

export default async function Accessibility() {
  const u = await requireUser(["student"]);
  const { t } = await getT();
  const s = await viewStudent(u);
  const reqs = await q<any>("select * from accommodation_requests where student_id=$1 order by created_at desc", [s.user_id]);
  // The accommodation tools belong to students registered with the centre (or
  // who have already asked). Everyone else just gets the display settings.
  const registered = Object.keys((s as any).accessibility || {}).length > 0 || reqs.length > 0;
  const noRamp = await q<any>("select code, name_ar, name_en from buildings where not has_ramp or not has_elevator");
  return (
    <>
      <PageHeader tag={t("الإتاحة والدمج", "Accessibility & inclusion")} title={t("الإتاحة والتسهيلات", "Accessibility & accommodations")} subtitle={t("إعدادات عرض مريحة، قراءة صوتية، وصف الصور والشرائح، تبسيط النصوص، طلبات التسهيلات، ومسارات ميسّرة في الحرم.", "Display settings, read-aloud, image & slide descriptions, text simplification, accommodation requests and step-free routes.")} />
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-4">
          <A11ySettingsCard />
          <Card title={t("التنقل الميسّر", "Step-free navigation")}>
            <p className="text-sm">{t("فعّل «مسار ميسّر» في الخريطة لتجنب الدرج. مبانٍ تحتاج انتباهًا:", "Enable 'step-free route' on the map to avoid stairs. Buildings needing attention:")}</p>
            <ul className="mt-1 text-sm">{noRamp.map((b) => <li key={b.code}> <Link className="text-brand" href={`/map?b=${b.code}`}>{b.code}</Link> {t(b.name_ar, b.name_en)}</li>)}</ul>
            <p className="mt-2 text-xs text-muted">{t("مواقف ذوي الإعاقة: A2 · السوار الذكي يرسل تنبيهات اهتزازية (انظر صفحة السلامة).", "Accessible parking: A2 · The smart wristband gives vibration alerts (see Safety).")}</p>
          </Card>
        </div>
        <div className="lg:col-span-2 space-y-4">
          <ContentTool />
          {!registered ? (
            <Card title={t("هل تحتاج تسهيلات دراسية؟", "Do you need academic accommodations?")}>
              <p className="text-sm leading-7 text-muted">
                {t("خدمات التسهيلات (وقت إضافي في الاختبارات، قاعات ميسّرة، مدوّن ملاحظات، تقنيات مساعدة) مخصصة للطلاب المسجّلين في مركز خدمات ذوي الإعاقة.", "Accommodations are for students registered with the Disability Services Centre."
                )}
              </p>
              <Link href="/map?b=A2" className="btn-ghost mt-3 inline-block text-sm">
                 {t("مركز خدمات ذوي الإعاقة — A2", "Disability Services Centre — A2")}
              </Link>
            </Card>
          ) : (
          <div className="grid gap-4 md:grid-cols-2">
            <AccommodationForm />
            <Card title={t("طلباتي", "My requests")}>
              {reqs.length === 0 ? <p className="text-sm text-muted">—</p> : <ul className="space-y-2 text-sm">{reqs.map((r) => <li key={r.id}><div className="flex justify-between"><b>{r.kind}</b><Badge tone={r.status === "approved" ? "green" : r.status === "rejected" ? "red" : "amber"}>{r.status}</Badge></div><div className="text-xs text-muted">{r.details}</div>{r.response && <div className="text-xs mt-1"> {r.response}</div>}</li>)}</ul>}
            </Card>
          </div>
          )}
        </div>
      </div>
    </>
  );
}
