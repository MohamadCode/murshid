import { requireUser } from "@/lib/auth";
import { getT } from "@/lib/i18n";
import { q } from "@/lib/db";
import { getStudent } from "@/lib/academics";
import { viewStudent } from "@/lib/viewer";
import { matchedScholarships } from "@/lib/matching";
import { PageHeader, Card, Badge, Stat } from "@/components/ui";
import { ApplyBox, EmergencyAid, AddScholarship } from "./client";

export default async function Scholarships() {
  const u = await requireUser(["student", "admin"]);
  const { t, lang } = await getT();
  if (u.role !== "student") {
    const apps = await q<any>("select a.*, s.name_ar as sname, us.name_ar from scholarship_apps a left join scholarships s on s.id=a.scholarship_id join users us on us.id=a.student_id order by a.created_at desc");
    return (
      <>
        <PageHeader title={t("إدارة المنح والمساعدات", "Scholarships admin")} />
        <div className="grid gap-4 lg:grid-cols-2">
          <AddScholarship />
          <Card title={t("الطلبات", "Applications")}>
            <ul className="space-y-2 text-sm">{apps.map((a) => <li key={a.id}><Badge tone={a.kind === "emergency" ? "red" : "blue"}>{a.kind}</Badge> {a.name_ar} — {a.sname || t("إعانة طارئة", "Emergency aid")}<div className="text-xs text-muted">{a.details}</div></li>)}</ul>
          </Card>
        </div>
      </>
    );
  }
  const s = await viewStudent(u);
  const list = await matchedScholarships(s);
  const applied = new Set((await q<{ scholarship_id: number }>("select scholarship_id from scholarship_apps where student_id=$1", [u.id])).map((a) => a.scholarship_id));
  const count = (st: string) => list.filter((x) => x.elig.status === st).length;
  return (
    <>
      <PageHeader tag={t("الدعم المالي", "Financial support")} title={t("المنح والمساعدات المالية", "Scholarships & financial aid")} subtitle={t("بدل البحث في عشرات المصادر: هذه المنح مرتبة حسب أهليتك، مع ما ينقصك والمستندات المطلوبة والموعد النهائي.", "Instead of searching dozens of sources: scholarships ranked by your eligibility, with gaps, documents and deadlines.")} />
      <div className="grid gap-3 grid-cols-3 mb-6">
        <Stat label={t("مؤهل", "Eligible")} value={count("eligible")} tone="good" />
        <Stat label={t("مؤهل جزئيًا", "Partially")} value={count("partial")} tone="warn" />
        <Stat label={t("غير مؤهل حاليًا", "Not yet")} value={count("ineligible")} />
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-3">
          {list.map((sc) => {
            const days = Math.ceil((new Date(sc.deadline).getTime() - Date.now()) / 864e5);
            return (
              <Card key={sc.id}>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2"><h3 className="font-bold">{lang === "ar" ? sc.name_ar : sc.name_en}</h3><Badge tone={sc.kind === "internal" ? "blue" : "brand"}>{sc.kind === "internal" ? t("داخلية", "Internal") : t("خارجية", "External")}</Badge></div>
                    <div className="text-xs text-muted">{sc.provider} ·  {sc.amount}</div>
                  </div>
                  <div className="text-end">
                    <Badge tone={sc.elig.status === "eligible" ? "green" : sc.elig.status === "partial" ? "amber" : "gray"}>{sc.elig.status === "eligible" ? t("مؤهل", "Eligible") : sc.elig.status === "partial" ? t("مؤهل جزئيًا", "Partial") : t("غير مؤهل", "Not eligible")}</Badge>
                    <div className={`text-xs mt-1 ${days <= 14 ? "text-red-600" : "text-muted"}`}>{t(`ينتهي بعد ${days} يوم`, `${days} days left`)}</div>
                  </div>
                </div>
                <p className="mt-2 text-sm">{lang === "ar" ? sc.description_ar : sc.description_en}</p>
                <div className="mt-2 grid gap-2 sm:grid-cols-2 text-xs">
                  <div>{sc.elig.met.map((m, i) => <div key={i} className="text-green-700">{t(m.ar, m.en)}</div>)}{sc.elig.missing.map((m, i) => <div key={i} className="text-amber-700">{t(m.ar, m.en)}</div>)}</div>
                  <div><b>{t("المستندات:", "Documents:")}</b> {sc.documents.join("، ") || "—"}</div>
                </div>
                {sc.elig.status !== "ineligible" && <ApplyBox id={sc.id} applied={applied.has(sc.id)} />}
              </Card>
            );
          })}
        </div>
        <div className="space-y-4">
          <EmergencyAid />
          <Card title={t("الإفصاح المالي", "Financial disclosure")}>
            <p className="text-sm">{s.financial_need ? t("أفصحت عن حاجة مالية (سري، يراه صندوق الطالب فقط).", "You declared financial need (confidential).") : t("لم تفصح عن حاجة مالية. يمكنك ذلك بسرية من الملف الشخصي لتظهر لك المنح المرتبطة.", "No financial need declared. You can do so confidentially in your profile.")}</p>
          </Card>
          <Card title={t("كيف أصل للمنحة؟", "How to qualify?")}>
            <p className="text-sm">{t("استخدم حاسبة «ماذا لو؟» في صفحة الإرشاد لمعرفة الدرجات التي تحتاجها لبلوغ المعدل المطلوب.", "Use the what-if calculator in Advising to see the grades you need.")}</p>
          </Card>
        </div>
      </div>
    </>
  );
}
