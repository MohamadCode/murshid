import { requireUser } from "@/lib/auth";
import { getT } from "@/lib/i18n";
import { getStudent } from "@/lib/academics";
import { viewStudent } from "@/lib/viewer";
import { PageHeader, Card } from "@/components/ui";
import { ProfileForm } from "./form";
import { PrivacyBox } from "./privacy-box";

export default async function Profile() {
  const u = await requireUser(["student"]);
  const { t, lang } = await getT();
  const s = await viewStudent(u);
  return (
    <>
      <PageHeader title={t("الملف الشخصي والخصوصية", "Profile & privacy")} />
      <div className="grid gap-4 lg:grid-cols-3">
        <Card title={t("بياناتي", "My info")}>
          <dl className="text-sm space-y-1">
            <div><dt className="inline text-muted">{t("الاسم:", "Name:")} </dt><dd className="inline">{lang === "ar" ? s.name_ar : s.name_en}</dd></div>
            <div><dt className="inline text-muted">{t("الرقم الجامعي:", "ID:")} </dt><dd className="inline">{s.student_no}</dd></div>
            <div><dt className="inline text-muted">{t("البريد:", "Email:")} </dt><dd className="inline" dir="ltr">{s.email}</dd></div>
            <div><dt className="inline text-muted">{t("التخصص:", "Major:")} </dt><dd className="inline">{lang === "ar" ? s.major_ar : s.major_en}</dd></div>
            <div><dt className="inline text-muted">{t("المستوى:", "Level:")} </dt><dd className="inline">{s.level}</dd></div>
          </dl>
          <p className="mt-3 text-xs text-muted">{t("البيانات الأكاديمية تأتي من نظام الجامعة ولا تُعدّل من هنا.", "Academic data comes from the university system.")}</p>
        </Card>
        <div className="lg:col-span-2 space-y-4">
          <ProfileForm s={{ consent_wellbeing: s.consent_wellbeing, consent_matching: s.consent_matching, financial_need: s.financial_need, interests: s.interests, free_slots: s.free_slots, study_style: s.study_style }} />
          <PrivacyBox />
        </div>
      </div>
    </>
  );
}
