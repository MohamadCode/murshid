import { requireUser } from "@/lib/auth";
import { getT } from "@/lib/i18n";
import { q } from "@/lib/db";
import { getStudent, getTranscript } from "@/lib/academics";
import { viewStudent } from "@/lib/viewer";
import { careerReadiness, matchedOpportunities } from "@/lib/matching";
import { CAREER_PATHS } from "@/lib/careers-data";
import { PageHeader, Card, Badge, Progress } from "@/components/ui";
import { OpportunityCard } from "@/components/opportunity-card";
import { GoalPicker, SkillEditor, Interview } from "./client";
import Link from "next/link";

export default async function Career() {
  const u = await requireUser(["student"]);
  const { t, lang } = await getT();
  const s = await viewStudent(u);
  const [apps, cv, tr, radar, events] = await Promise.all([
    q<any>("select opportunity_id from applications where student_id=$1", [u.id]),
    q<any>("select 1 from cvs where student_id=$1", [u.id]),
    getTranscript(u.id),
    matchedOpportunities(s, ["course", "competition", "hackathon", "workshop", "volunteer"]),
    q<any>("select count(*)::int as n from event_rsvps where student_id=$1", [u.id]),
  ]);
  const r = careerReadiness(s, { applications: apps.length, events: events[0].n, hasCv: cv.length > 0 });
  const path = r.path;
  const done = new Set(tr.filter((x) => x.status !== "failed").map((x) => x.course_code));
  const courseNames = await q<any>("select code, name_ar, name_en from courses where code = any($1)", [path?.courses || []]);
  const appliedSet = new Set(apps.map((a) => a.opportunity_id));
  return (
    <>
      <PageHeader tag={t("المسار المهني", "Career path")} title={t("الجاهزية المهنية", "Career readiness")} subtitle={t("اربط دراستك بهدفك الوظيفي: مهارات، مقررات اختيارية، شهادات، مشاريع، وفرص تطوير (دورات ومسابقات وهاكاثونات).", "Connect your studies to your career goal: skills, electives, certifications, projects and growth opportunities.")}>
        <Link href="/cv" className="btn-ghost">{t("السيرة الذاتية", "CV")}</Link>
        <Link href="/internships" className="btn-primary">{t("فرص التدريب", "Internships")}</Link>
      </PageHeader>
      <div className="grid gap-4 lg:grid-cols-3">
        <Card title={t("هدفي المهني", "My career goal")}>
          <GoalPicker current={s.career_goal || ""} options={Object.entries(CAREER_PATHS).map(([k, v]) => ({ k, label: t(v.ar, v.en) }))} />
          <div className="mt-4 text-center">
            <div className="text-5xl font-bold text-brand">{r.percent}%</div>
            <div className="text-sm text-muted">{t("مقياس الجاهزية المهنية", "Career readiness score")}</div>
            <div className="mt-2"><Progress value={r.percent} /></div>
          </div>
          <ul className="mt-3 text-xs text-muted space-y-0.5">
            <li>• {t("المهارات (٦٠٪)", "Skills (60%)")}: {r.have.length}/{path?.skills.length || 0}</li>
            <li>• {t("التقدم الدراسي (١٥٪)", "Study progress (15%)")}</li>
            <li>• {t("السيرة الذاتية (١٠٪)", "CV (10%)")}: {cv.length ? "" : ""}</li>
            <li>• {t("التقديم على فرص (١٠٪) والفعاليات (٥٪)", "Applications (10%) & events (5%)")}</li>
          </ul>
        </Card>
        <Card className="lg:col-span-2" title={t("خارطة الطريق", "Roadmap")}>
          {!path ? <p className="text-sm text-muted">{t("اختر هدفًا مهنيًا أولًا.", "Pick a career goal first.")}</p> : (
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <h3 className="text-sm font-bold mb-1">1. {t("المهارات", "Skills")}</h3>
                <SkillEditor skills={s.skills} required={path.skills} />
              </div>
              <div>
                <h3 className="text-sm font-bold mb-1">2. {t("المقررات المرتبطة", "Related courses")}</h3>
                <ul className="text-sm space-y-1">{courseNames.map((c) => <li key={c.code}>{done.has(c.code) ? "" : ""} <b>{c.code}</b> {lang === "ar" ? c.name_ar : c.name_en}</li>)}</ul>
                <h3 className="text-sm font-bold mt-3 mb-1">3. {t("شهادات احترافية مقترحة", "Suggested certifications")}</h3>
                <ul className="text-sm list-disc ps-5">{path.certifications.map((c) => <li key={c}>{c}</li>)}</ul>
                <h3 className="text-sm font-bold mt-3 mb-1">4. {t("مشاريع لملف إنجازاتك", "Portfolio projects")}</h3>
                <ul className="text-sm list-disc ps-5">{path.projects.map((p) => <li key={p.en}>{t(p.ar, p.en)}</li>)}</ul>
              </div>
            </div>
          )}
        </Card>
      </div>
      <h2 className="mt-8 mb-3 text-lg font-bold">{t("رادار الفرص: دورات، مسابقات، هاكاثونات وتطوع", "Opportunity radar: courses, competitions, hackathons, volunteering")}</h2>
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">{radar.map((o) => <OpportunityCard key={o.id} o={o} applied={appliedSet.has(o.id)} />)}</div>
      <Card className="mt-8" title={t("محاكاة مقابلة وظيفية", "Mock interview")}>
        <Interview role={s.career_goal || ""} />
      </Card>
      <Badge tone="gray">{t("الفرص الافتراضية للعرض فقط", "Sample opportunities for demo")}</Badge>
    </>
  );
}
