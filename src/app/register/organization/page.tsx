import Link from "next/link";
import { getT } from "@/lib/i18n";
import { ORG_SIZES } from "@/lib/university";
import { OrgForm } from "./form";

export const dynamic = "force-dynamic";

export default async function OrgRegisterPage() {
  const { t } = await getT();
  return (
    <div className="mx-auto max-w-xl p-6">
      <Link href="/login" className="text-sm text-brand">{t("العودة لتسجيل الدخول", "Back to sign in")}</Link>
      <h1 className="mt-4 text-2xl font-bold">{t("تسجيل منشأة", "Register an organization")}</h1>
      <p className="mt-1 text-sm text-muted">
        {t("للجهات التي ترغب في نشر فرص التدريب التعاوني والوظائف لطلاب الجامعة. يُراجع الطلب من إدارة المنصة قبل التفعيل.", "For employers posting co-op and graduate roles. Applications are reviewed before activation."
        )}
      </p>
      <OrgForm sizes={ORG_SIZES.map((s) => ({ ...s }))} />
    </div>
  );
}
