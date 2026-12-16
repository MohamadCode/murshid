import { requireUser } from "@/lib/auth";
import { getT } from "@/lib/i18n";
import { q } from "@/lib/db";
import { getStudent } from "@/lib/academics";
import { viewStudent } from "@/lib/viewer";
import { matchedOpportunities } from "@/lib/matching";
import { PageHeader, Card, Badge } from "@/components/ui";
import { OpportunityCard } from "@/components/opportunity-card";

export default async function Internships() {
  const u = await requireUser(["student"]);
  const { t, lang } = await getT();
  const s = await viewStudent(u);
  const list = await matchedOpportunities(s, ["coop", "summer", "job"]);
  const mine = await q<any>("select a.*, o.title, o.company_name from applications a join opportunities o on o.id=a.opportunity_id where a.student_id=$1 order by a.created_at desc", [u.id]);
  const applied = new Set(mine.map((a) => a.opportunity_id));
  const alumni = await q<any>(
    `select u.name_ar, u.name_en, st.major_code, st.employer, st.job_title, st.grad_term, st.story, st.skills
       from students st join users u on u.id = st.user_id
      where st.status = 'graduated' and st.employer is not null
      order by st.grad_term desc limit 4`
  ).catch(() => [] as any[]);
  const kw = encodeURIComponent(`${s.career_goal || s.major_en} intern`);
  const location = encodeURIComponent("Saudi Arabia");
  return (
    <>
      <PageHeader tag={t("التدريب والتوظيف", "Training & employment")} title={t("التدريب التعاوني والوظائف", "Co-op training & jobs")} subtitle={t("نطابق الفرص مع تخصصك ومعدلك وساعاتك المنجزة ومهاراتك، مع شرح نسبة التطابق وما ينقصك.", "Matched to your major, GPA, credits and skills — with an explained match score and gaps.")} />
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2 grid gap-3 md:grid-cols-2 content-start">{list.map((o) => <OpportunityCard key={o.id} o={o} applied={applied.has(o.id)} />)}</div>
        <div className="space-y-4">
          <Card title={t("طلباتي", "My applications")}>
            {mine.length === 0 ? <p className="text-sm text-muted">—</p> : <ul className="space-y-2 text-sm">{mine.map((a) => <li key={a.id}><div>{a.title}</div><div className="text-xs text-muted">{a.company_name} · <Badge tone={a.status === "accepted" ? "green" : a.status === "rejected" ? "red" : "blue"}>{a.status}</Badge> · {a.match}%</div></li>)}</ul>}
          </Card>
          <Card title={t("ابحث أيضًا في LinkedIn", "Also search LinkedIn")}>
            <p className="text-xs text-muted mb-2">{t("واجهة LinkedIn البرمجية للوظائف متاحة للشركاء المعتمدين فقط، لذلك نفتح لك بحثًا جاهزًا بتخصصك وهدفك.", "LinkedIn's jobs API is partner-only, so we open a ready-made search for your profile.")}</p>
            <div className="flex flex-col gap-2">
              <a className="btn-ghost" target="_blank" rel="noreferrer" href={`https://www.linkedin.com/jobs/search/?keywords=${kw}&location=${location}`}>{t("تدريب", "Internships")}: {s.career_goal || s.major_en}</a>
              <a className="btn-ghost" target="_blank" rel="noreferrer" href={`https://www.linkedin.com/jobs/search/?keywords=${encodeURIComponent(`${s.major_en} co-op`)}&location=${location}`}>{t("تدريب تعاوني", "Co-op")}: {lang === "ar" ? s.major_ar : s.major_en}</a>
            </div>
          </Card>
          {alumni.length > 0 && (
            <Card title={t("من التدريب إلى الوظيفة", "From internship to job")}>
              <p className="mb-2 text-xs text-muted">{t("خريجون من الجامعة بدأوا بتدريب تعاوني وانتهوا بوظيفة.", "Graduates who started with a co-op and ended with a job.")}</p>
              <ul className="space-y-3 text-sm">
                {alumni.map((a: any, i: number) => (
                  <li key={i} className="rounded-xl border border-line bg-paper p-2">
                    <div className="font-bold"> {lang === "ar" ? a.name_ar : a.name_en} <span className="text-xs font-normal text-muted">· {a.major_code} · {a.grad_term}</span></div>
                    <div className="text-xs">{a.job_title} — {a.employer}</div>
                    {a.story && <div className="mt-1 text-xs text-muted">{a.story}</div>}
                  </li>
                ))}
              </ul>
            </Card>
          )}
          <Card title={t("للجهات", "For employers")}>
            <p className="text-sm">{t("تستطيع الشركات نشر فرصها مباشرة من «بوابة جهات التدريب» ويصل الإشعار للطلاب المطابقين.", "Employers post directly via the employer portal and matching students are notified.")}</p>
          </Card>
        </div>
      </div>
    </>
  );
}
