import { requireUser } from "@/lib/auth";
import { getT } from "@/lib/i18n";
import { listMaterials } from "@/lib/services";
import { q } from "@/lib/db";
import { PageHeader, Card, Badge } from "@/components/ui";
import { UploadMaterial, DeleteMaterial, TestSearch } from "./client";

export default async function Materials() {
  const u = await requireUser(["admin", "faculty"]);
  const { t } = await getT();
  const mine = u.role === "faculty"
    ? (await q<any>("select distinct course_code as code from sections where instructor_id=$1 order by 1", [u.id])).map((c: any) => c.code)
    : null;
  const all = await listMaterials();
  const list = mine ? all.filter((m: any) => mine.includes(m.course_code)) : all;
  const courses = mine ? mine.map((code: string) => ({ code })) : await q<any>("select code from courses order by code");
  const totalPages = list.reduce((a: number, m: any) => a + m.pages, 0);
  return (
    <>
      <PageHeader tag={t("قاعدة معرفة شرح المقررات", "Course explainer knowledge base")} title={t("مناهج المقررات", "Course materials")} subtitle={t(`${list.length} ملف · ${totalPages} صفحة مفهرسة. كل صفحة تُحفظ برقمها ليُذكر المصدر عند الشرح.`, `${list.length} files · ${totalPages} indexed pages. Each page keeps its number so the source can be cited.`)} />
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-4">
          <UploadMaterial courses={courses.map((c: any) => c.code)} />
          <Card title={t("للملفات الكبيرة (مثل ٣٦ ملفًا × ٥٠٠ صفحة)", "For large collections")}>
            <ol className="list-decimal ps-5 text-sm space-y-1">
              <li>{t("ضع الملفات في مجلد باسم رمز المقرر:", "Put files in a folder named by course code:")} <code>data/materials/CS350/</code></li>
              <li>{t("شغّل الأمر:", "Run:")} <code>npm run ingest</code></li>
              <li>{t("يعالج السكربت كل الملفات مرة واحدة ويتخطى المعالَج مسبقًا.", "The script processes everything once and skips already-indexed files.")}</li>
            </ol>
            <p className="mt-2 text-xs text-muted">{t("الرفع من المتصفح مناسب للملفات حتى ~4MB على Vercel؛ الأكبر عبر السكربت.", "Browser upload suits files up to ~4MB on Vercel; larger via the script.")}</p>
          </Card>
          <TestSearch />
        </div>
        <Card className="lg:col-span-2" title={t("الملفات المفهرسة", "Indexed files")}>
          <div className="overflow-x-auto">
            <table className="table">
            <thead><tr><th>{t("المقرر", "Course")}</th><th>{t("العنوان", "Title")}</th><th>{t("الصفحات", "Pages")}</th><th>{t("الحالة", "Status")}</th><th></th></tr></thead>
            <tbody>{list.map((m: any) => (
              <tr key={m.id}><td><b>{m.course_code}</b></td><td><div>{m.title}</div><div className="text-[10px] text-muted">{m.filename}</div></td><td>{m.pages}</td><td><Badge tone={m.status === "ready" ? "green" : "amber"}>{m.status}</Badge></td><td><DeleteMaterial id={m.id} /></td></tr>
            ))}</tbody>
            </table>
          </div>
        </Card>
      </div>
    </>
  );
}
