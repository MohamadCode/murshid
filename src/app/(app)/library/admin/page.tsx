import { requireUser } from "@/lib/auth";
import { getT } from "@/lib/i18n";
import { q } from "@/lib/db";
import { demandForecast } from "@/lib/services";
import { PageHeader, Card, Stat, Badge } from "@/components/ui";
import { AddBook, BulkImport, InventoryRow } from "./client";

export default async function LibraryAdmin() {
  await requireUser(["librarian"]);
  const { t } = await getT();
  const [forecast, books, [stats]] = await Promise.all([
    demandForecast(),
    q<any>("select * from books order by created_at desc, id desc"),
    q<any>(`select (select count(*)::int from books) as books, (select coalesce(sum(copies),0)::int from books) as copies,
              (select count(*)::int from loans where status in ('borrowed','reserved')) as active, (select count(*)::int from loans where status='waitlist') as waitlist`),
  ]);
  const maxPred = Math.max(1, ...forecast.map((f) => f.predicted));
  return (
    <>
      <PageHeader tag={t("إدارة المكتبة", "Library administration")} title={t("إدارة المكتبة الرقمية", "Digital library admin")} subtitle={t("أضف الكتب الجديدة (مع توليد الملخص والتصنيف تلقائيًا)، وتابع التنبؤ بالطلب لتوفير النسخ قبل وقت الذروة.", "Add new books (AI generates summary & tags) and use demand forecasting to stock copies before peaks.")} />
      <div className="grid gap-3 grid-cols-2 lg:grid-cols-4 mb-6">
        <Stat label={t("العناوين", "Titles")} value={stats.books} />
        <Stat label={t("النسخ", "Copies")} value={stats.copies} />
        <Stat label={t("إعارات وحجوزات نشطة", "Active loans")} value={stats.active} />
        <Stat label={t("قوائم الانتظار", "Waitlist")} value={stats.waitlist} tone={stats.waitlist ? "warn" : "default"} />
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-4">
          <AddBook />
          <BulkImport />
        </div>
        <Card className="lg:col-span-2" title={t(` التنبؤ بالطلب (الاختبارات بعد ${forecast[0]?.daysToExam ?? "—"} يومًا)`, ` Demand forecast (exams in ${forecast[0]?.daysToExam ?? "—"} days)`)}>
          <div className="overflow-x-auto">
            <table className="table">
              <thead><tr><th>{t("الكتاب", "Book")}</th><th>{t("إعارات ٣٠ يوم", "Loans 30d")}</th><th>{t("طلاب المقررات", "Enrolled")}</th><th>{t("الطلب المتوقع", "Predicted")}</th><th>{t("النسخ", "Copies")}</th><th>{t("التوصية", "Action")}</th></tr></thead>
              <tbody>
                {forecast.slice(0, 12).map((f) => (
                  <tr key={f.id}>
                    <td className="max-w-56"><div className="truncate font-semibold">{f.title}</div><div className="text-[10px] text-muted">{f.course_codes.join(", ")}</div></td>
                    <td>{f.loans30}</td>
                    <td>{f.enrolled}</td>
                    <td className="min-w-28"><div className="flex items-center gap-1"><div className="h-2 rounded bg-brand" style={{ width: `${(f.predicted / maxPred) * 70}px` }} />{f.predicted}</div></td>
                    <td>{f.copies}</td>
                    <td>{f.shortage > 0 ? <Badge tone="red">{t(`أضف ${f.shortage} نسخ`, `Add ${f.shortage}`)}</Badge> : <Badge tone="green">{t("كافٍ", "OK")}</Badge>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-2 text-[11px] text-muted">{t("المعادلة: (إعارات ٣٠ يوم × ٠٫٨ + عدد طلاب المقررات المرتبطة × ٠٫٣٥ + قائمة الانتظار) × معامل قرب الاختبارات.", "Formula: (30-day loans × 0.8 + linked enrollments × 0.35 + waitlist) × exam-proximity factor.")}</p>
        </Card>
      </div>
      <Card className="mt-4" title={t("المخزون", "Inventory")}>
        <div className="overflow-x-auto">
          <table className="table">
            <thead><tr><th>{t("العنوان", "Title")}</th><th>{t("المؤلف", "Author")}</th><th>{t("التصنيف", "Category")}</th><th>{t("المقررات", "Courses")}</th><th>{t("النسخ", "Copies")}</th><th></th></tr></thead>
            <tbody>{books.map((b) => <InventoryRow key={b.id} b={b} />)}</tbody>
          </table>
        </div>
      </Card>
    </>
  );
}
