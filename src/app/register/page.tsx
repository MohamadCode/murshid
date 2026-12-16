import Link from "next/link";
import { getT } from "@/lib/i18n";
import { q } from "@/lib/db";
import { UNIVERSITY } from "@/lib/university";
import { RegisterForm } from "./form";

export const dynamic = "force-dynamic";

export default async function RegisterPage() {
  const { t } = await getT();
  const majors = await q<{ code: string; name_ar: string; name_en: string }>(
    "select code, name_ar, name_en from majors order by code"
  );
  return (
    <div className="mx-auto max-w-xl p-6">
      <Link href="/login" className="text-sm text-brand">{t("العودة لتسجيل الدخول", "Back to sign in")}</Link>
      <h1 className="mt-4 text-2xl font-bold">{t("إنشاء حساب طالب", "Create a student account")}</h1>
      <p className="mt-1 text-sm text-muted">
        {t(
          `سجّل ببريدك الجامعي (${UNIVERSITY.studentEmailDomains.map((d) => "@" + d).join(" أو ")}). لا نطلب كلمة مرور — نرسل رمزًا للتأكد أن البريد لك.`,
          `Use your university email. No password — we send a code to confirm the address is yours.`
        )}
      </p>
      <RegisterForm majors={majors} />
    </div>
  );
}
