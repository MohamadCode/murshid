import { requireUser } from "@/lib/auth";
import { getT } from "@/lib/i18n";
import { getStudent, computeRisk, recommendCourses, graduationPlan, getTranscript } from "@/lib/academics";
import { viewStudent } from "@/lib/viewer";
import { PageHeader, Card, Badge, Progress, riskTone } from "@/components/ui";
import { WhatIf, ExplainPlan, BookButton } from "./client";
import Link from "next/link";

export default async function Advising() {
  const u = await requireUser(["student"]);
  const { t, lang } = await getT();
  const s = await viewStudent(u);
  const [risk, rec, plan, tr] = await Promise.all([computeRisk(s), recommendCourses(s), graduationPlan(s), getTranscript(u.id)]);
  const nm = (x: { name_ar: string; name_en: string }) => (lang === "ar" ? x.name_ar : x.name_en);
  const inProg = tr.filter((x) => x.status === "in_progress");
  return (
    <>
      <PageHeader tag={t("الإرشاد الأكاديمي", "Academic advising")} title={t("الإرشاد الأكاديمي", "Academic advising")} subtitle={t("توصيات مقررات مع أسبابها، إنذار مبكر للتعثر، وخطة تخرج مخصّصة.", "Explained course recommendations, early warning and a personal graduation plan.")}>
        <BookButton />
        <Link href="/assistant" className="btn-primary">{t("اسأل المرشد الذكي", "Ask the AI advisor")}</Link>
      </PageHeader>
      <div className="grid gap-4 lg:grid-cols-3">
        <Card title={t("مؤشر الخطر الأكاديمي", "Academic risk indicator")}>
          <div className="flex items-center gap-3">
            <div className="text-4xl font-bold">{risk.score}</div>
            <div className="flex-1"><Badge tone={riskTone(risk.level)}>{risk.level === "high" ? t("مرتفع", "High") : risk.level === "medium" ? t("متوسط", "Medium") : t("منخفض", "Low")}</Badge><div className="mt-2"><Progress value={risk.score} tone={risk.level === "high" ? "red" : risk.level === "medium" ? "amber" : "green"} /></div></div>
          </div>
          <h3 className="mt-4 text-sm font-bold">{t("لماذا؟", "Why?")}</h3>
          <ul className="mt-1 space-y-1 text-sm">
            {risk.factors.map((f, i) => <li key={i} className="flex justify-between gap-2"><span>• {t(f.ar, f.en)}</span><span className="text-xs text-muted">+{f.points}</span></li>)}
            {!risk.factors.length && <li className="text-green-700">{t("لا توجد مؤشرات خطر", "No risk factors")}</li>}
          </ul>
          <p className="mt-3 text-xs text-muted">{t("يُشارك المؤشر مع مرشدك الأكاديمي فقط لمساعدتك مبكرًا.", "Shared only with your academic advisor to help you early.")}</p>
        </Card>
        <Card className="lg:col-span-2" title={t("المقررات المقترحة للفصل القادم", "Recommended courses for next term")} action={<Link href={`/schedule?courses=${rec.list.map((r) => r.code).join(",")}`} className="btn-ghost !py-1 text-xs">{t("ابنِ جدولها", "Build timetable")}</Link>}>
          {rec.note && <div className="mb-3 rounded-lg bg-amber-50 p-2 text-sm text-amber-900">{t(rec.note.ar, rec.note.en)}</div>}
          <ul className="divide-y divide-line">
            {rec.list.map((r) => (
              <li key={r.code} className="py-2">
                <div className="flex items-center justify-between gap-2"><div><b>{r.code}</b> {nm(r)}</div><div className="flex gap-1"><Badge tone={r.type === "elective" ? "blue" : "gray"}>{r.type}</Badge><Badge>{r.credits} {t("س", "cr")}</Badge></div></div>
                <div className="text-xs text-muted mt-0.5">{r.reasons.map((x) => t(x.ar, x.en)).join(" · ")}</div>
              </li>
            ))}
          </ul>
          <div className="mt-2 text-xs text-muted">{t("المجموع:", "Total:")} {rec.list.reduce((a, r) => a + r.credits, 0)} / {rec.maxCredits} {t("ساعة", "credits")}</div>
        </Card>
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2" title={t("خطة التخرج المخصّصة", "Personal graduation plan")}>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            <div className="rounded-xl border border-dashed border-brand p-3">
              <div className="text-xs font-bold text-brand">{t("الفصل الحالي", "Current term")} · 2026-FA</div>
              <ul className="mt-1 text-sm">{inProg.map((c) => <li key={c.course_code}>{c.course_code} <span className="text-muted text-xs">{nm(c)}</span></li>)}</ul>
            </div>
            {plan.terms.map((term) => (
              <div key={term.term} className="rounded-xl border border-line p-3">
                <div className="flex justify-between text-xs font-bold"><span>{term.term}{term.term.endsWith("SU") ? t("(صيفي)", "(summer)") : ""}</span><span className="text-muted">{term.credits} {t("س", "cr")}</span></div>
                <ul className="mt-1 text-sm">{term.courses.map((c) => <li key={c.code}>{c.code} <span className="text-muted text-xs">{nm(c)}</span></li>)}</ul>
              </div>
            ))}
          </div>
          <p className="mt-3 text-xs text-muted">{t(`التخرج المتوقع: ${plan.terms.at(-1)?.term}. المقررات الاختيارية المختارة حسب هدفك المهني: ${plan.electives.join("، ")}`, `Expected graduation: ${plan.terms.at(-1)?.term}. Electives chosen for your career goal: ${plan.electives.join(", ")}`)}</p>
          <ExplainPlan />
        </Card>
        <WhatIf gpa={s.gpa} credits={s.credits_done} />
      </div>
      <Card className="mt-4" title={t("السجل الأكاديمي", "Transcript")}>
        <div className="overflow-x-auto">
          <table className="table">
            <thead><tr><th>{t("الفصل", "Term")}</th><th>{t("المقرر", "Course")}</th><th>{t("الساعات", "Cr")}</th><th>{t("التقدير", "Grade")}</th><th>{t("الحالة", "Status")}</th></tr></thead>
            <tbody>{tr.map((r, i) => <tr key={i}><td>{r.term}</td><td><b>{r.course_code}</b> {nm(r)}</td><td>{r.credits}</td><td>{r.grade || "—"}</td><td><Badge tone={r.status === "failed" ? "red" : r.status === "in_progress" ? "blue" : "green"}>{r.status === "failed" ? t("راسب", "Failed") : r.status === "in_progress" ? t("قيد الدراسة", "In progress") : t("ناجح", "Passed")}</Badge></td></tr>)}</tbody>
          </table>
        </div>
      </Card>
    </>
  );
}
