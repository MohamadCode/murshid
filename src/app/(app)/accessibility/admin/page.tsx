import { requireUser } from "@/lib/auth";
import { getT } from "@/lib/i18n";
import { q } from "@/lib/db";
import { PageHeader, Card, Stat, Badge } from "@/components/ui";
import { RequestRow } from "./row";

export default async function A11yAdmin() {
  await requireUser(["disability"]);
  const { t, lang } = await getT();
  const reqs = await q<any>("select r.*, u.name_ar, u.name_en, s.student_no, s.major_code from accommodation_requests r join users u on u.id=r.student_id join students s on s.user_id=r.student_id order by (r.status='new') desc, r.created_at desc");
  const buildings = await q<any>("select code, name_ar, name_en, has_ramp, has_elevator, floors from buildings order by code");
  return (
    <>
      <PageHeader tag={t("مركز خدمات ذوي الإعاقة", "Disability services")} title={t("طلبات التسهيلات وتدقيق الإتاحة", "Accommodations & accessibility audit")} />
      <div className="grid gap-3 grid-cols-3 mb-6">
        <Stat label={t("طلبات جديدة", "New")} value={reqs.filter((r) => r.status === "new").length} tone="warn" />
        <Stat label={t("تمت الموافقة", "Approved")} value={reqs.filter((r) => r.status === "approved").length} tone="good" />
        <Stat label={t("مبانٍ تحتاج تحسين", "Buildings to fix")} value={buildings.filter((b) => !b.has_ramp || (!b.has_elevator && b.floors > 1)).length} tone="bad" />
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2" title={t("الطلبات", "Requests")}>
          {reqs.length === 0 ? <p className="text-sm text-muted">{t("لا طلبات بعد. جرّب إرسال طلب من حساب الطالبة.", "No requests yet. Submit one from the student account.")}</p> : (
            <ul className="space-y-3">{reqs.map((r) => <RequestRow key={r.id} r={{ ...r, display: `${lang === "ar" ? r.name_ar : r.name_en} · ${r.student_no} · ${r.major_code}` }} />)}</ul>
          )}
        </Card>
        <Card title={t("تدقيق إتاحة المباني", "Building accessibility audit")}>
          <table className="table"><tbody>{buildings.map((b) => (
            <tr key={b.code}><td><b>{b.code}</b> <span className="text-xs">{lang === "ar" ? b.name_ar : b.name_en}</span></td><td><Badge tone={b.has_ramp ? "green" : "red"}>{t("منحدر", "Ramp")}</Badge></td><td><Badge tone={b.has_elevator || b.floors <= 1 ? "green" : "red"}>{t("مصعد", "Lift")}</Badge></td></tr>
          ))}</tbody></table>
        </Card>
      </div>
    </>
  );
}
