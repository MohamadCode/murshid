import { requireUser } from "@/lib/auth";
import { getT } from "@/lib/i18n";
import { one } from "@/lib/db";
import { getStudent } from "@/lib/academics";
import { viewStudent } from "@/lib/viewer";
import { PageHeader } from "@/components/ui";
import { CvBuilder } from "./builder";

export default async function CvPage() {
  const u = await requireUser(["student"]);
  const { t } = await getT();
  const s = await viewStudent(u);
  const saved = await one<{ data: any }>("select data from cvs where student_id=$1", [u.id]);
  return (
    <>
      <div className="no-print">
        <PageHeader tag={t("المسار المهني", "Career path")} title={t("السيرة الذاتية", "Curriculum vitae")} subtitle={t("سيرة تُبنى من سجلك الأكاديمي ومشاريعك الفعلية، مع تحليل الفجوات بين مهاراتك ومتطلبات الوظيفة المستهدفة.", "A CV generated from your real record, plus a skill-gap analysis against your target job.")} />
      </div>
      <CvBuilder saved={saved?.data || null} userId={u.id} goal={s.career_goal || ""} />
    </>
  );
}
