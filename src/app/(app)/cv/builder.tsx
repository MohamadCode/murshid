"use client";
import { useState } from "react";
import { useT } from "@/components/providers";
import { Badge, Progress } from "@/components/ui";
import { Markdown } from "@/components/markdown";
import { streamPost } from "@/components/stream-chat";

type CV = { name: string; email: string; headline: string; summary: string; education: any[]; coursework: string[]; skills: string[]; projects: { title: string; description: string; bullets?: string[] }[]; experience: { title: string; org: string; period: string; bullets: string[] }[]; activities: string[]; public?: boolean; template?: string };

export function CvBuilder({ saved, userId, goal }: { saved: CV | null; userId: number; goal: string }) {
  const t = useT();
  const [cv, setCv] = useState<CV | null>(saved);
  const [projects, setProjects] = useState("");
  const [experience, setExperience] = useState("");
  const [lang, setLang] = useState("en");
  const [busy, setBusy] = useState("");
  const [msg, setMsg] = useState("");
  const [job, setJob] = useState("");
  const [gap, setGap] = useState<any>(null);
  const [extra, setExtra] = useState("");

  const generate = async () => {
    setBusy("gen");
    const r = await fetch("/api/cv/generate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ lang, projects, experience }) });
    const j = await r.json();
    setCv({ ...j.cv, template: cv?.template || "modern", public: cv?.public || false });
    setBusy("");
  };
  const save = async (next = cv) => {
    if (!next) return;
    await fetch("/api/cv", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(next) });
    setMsg(t("تم الحفظ", "Saved"));
    setTimeout(() => setMsg(""), 2000);
  };
  const analyze = async () => {
    setBusy("gap");
    const r = await fetch("/api/cv/gap", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ jobText: job, goal }) });
    setGap(await r.json());
    setBusy("");
  };
  const upd = (patch: Partial<CV>) => setCv((c) => (c ? { ...c, ...patch } : c));

  return (
    <div className="grid gap-4 xl:grid-cols-5">
      <div className="xl:col-span-2 space-y-4 no-print">
        <section className="card space-y-2">
          <h2 className="font-bold"><span className="step">١</span>{t("أنشئ سيرتك من سجلك", "Generate from your record")}</h2>
          <p className="text-xs text-muted">{t("نستخدم تلقائيًا: تخصصك، معدلك، المقررات المتفوق فيها، مهاراتك، الفعاليات والتدريب المقبول.", "We use your major, GPA, top courses, skills, events and accepted training.")}</p>
          <label className="label">{t("مشاريعك (سطر لكل مشروع: العنوان: الوصف)", "Projects (one per line — Title: description)")}</label>
          <textarea className="input" rows={3} value={projects} onChange={(e) => setProjects(e.target.value)} placeholder="مثال: نظام إدارة مكتبة — Next.js و PostgreSQL" dir="ltr" />
          <label className="label">{t("خبرات أو تطوع (سطر لكل خبرة)", "Experience / volunteering (one per line)")}</label>
          <textarea className="input" rows={2} value={experience} onChange={(e) => setExperience(e.target.value)} dir="ltr" />
          <div className="flex gap-2">
            <select className="input !w-auto" value={lang} onChange={(e) => setLang(e.target.value)}><option value="en">English</option><option value="ar">العربية</option></select>
            <button onClick={generate} disabled={!!busy} className="btn-primary flex-1">{busy === "gen" ? "…" : `${t("أنشئ / حسّن السيرة", "Generate / improve")}`}</button>
          </div>
        </section>
        <section className="card space-y-2">
          <h2 className="font-bold"><span className="step">٢</span>{t("تحليل الفجوات مع وظيفة", "Gap analysis vs a job")}</h2>
          <textarea className="input" rows={4} value={job} onChange={(e) => setJob(e.target.value)} placeholder={t("الصق نص إعلان الوظيفة هنا، أو اتركه فارغًا لاستخدام هدفك المهني", "Paste a job posting, or leave empty to use your career goal")} />
          <button onClick={analyze} disabled={!!busy} className="btn-dark w-full">{busy === "gap" ? "…" : t("حلّل الفجوات", "Analyze gaps")}</button>
          {gap && (
            <div className="rounded-xl bg-paper p-3 text-sm">
              <div className="flex items-center gap-2"><b>{gap.score}%</b><Progress value={gap.score} tone={gap.score >= 70 ? "green" : "amber"} /></div>
              <div className="mt-2 flex flex-wrap gap-1">{gap.have.map((s: string) => <Badge key={s} tone="green"> {s}</Badge>)}{gap.missing.map((s: string) => <Badge key={s} tone="red"> {s}</Badge>)}</div>
              {gap.howTo.length > 0 && <ul className="mt-2 text-xs space-y-1">{gap.howTo.map((h: any) => <li key={h.skill}><b>{h.skill}</b>: {h.courses.length ? h.courses.join("، ") : t("دورة خارجية أو مشروع شخصي (راجع رادار الفرص)", "external course or personal project (see radar)")}</li>)}</ul>}
            </div>
          )}
          <div className="flex gap-2">
            <button disabled={!cv || !!busy} onClick={async () => { setBusy("cover"); await streamPost("/api/cv/cover", { jobText: job, kind: "cover" }, setExtra); setBusy(""); }} className="btn-ghost flex-1 text-xs">{t("خطاب تقديم", "Cover letter")}</button>
            <button disabled={!cv || !!busy} onClick={async () => { setBusy("li"); await streamPost("/api/cv/cover", { kind: "linkedin" }, setExtra); setBusy(""); }} className="btn-ghost flex-1 text-xs">in {t("نبذة LinkedIn", "LinkedIn about")}</button>
          </div>
          {extra && <div className="rounded-xl bg-paper p-3"><Markdown text={extra} /></div>}
        </section>
      </div>
      <div className="xl:col-span-3">
        {!cv ? (
          <div className="card text-center text-muted py-16">{t("اضغط «أنشئ السيرة» لتظهر هنا.", "Click Generate to build your CV.")}</div>
        ) : (
          <>
            <div className="no-print mb-2 flex flex-wrap items-center gap-2">
              <select className="input !w-auto" value={cv.template || "modern"} onChange={(e) => upd({ template: e.target.value })}><option value="modern">{t("قالب عصري", "Modern")}</option><option value="classic">{t("قالب كلاسيكي", "Classic")}</option></select>
              <button onClick={() => save()} className="btn-primary">{t("حفظ", "Save")}</button>
              <button onClick={() => window.print()} className="btn-ghost">{t("تصدير PDF", "Export PDF")}</button>
              <label className="flex items-center gap-1 text-sm"><input type="checkbox" checked={!!cv.public} onChange={(e) => { const n = { ...cv, public: e.target.checked }; setCv(n); save(n); }} /> {t("ملف إنجازات عام", "Public portfolio")}</label>
              {cv.public && <a className="text-xs text-brand" href={`/portfolio/${userId}`} target="_blank">/portfolio/{userId}</a>}
              <span className="text-sm text-green-700">{msg}</span>
            </div>
            <CvSheet cv={cv} editable onChange={upd} />
          </>
        )}
      </div>
    </div>
  );
}

export function CvSheet({ cv, editable, onChange }: { cv: CV; editable?: boolean; onChange?: (p: Partial<CV>) => void }) {
  const classic = cv.template === "classic";
  const rtl = /[؀-ۿ]/.test(cv.summary || cv.headline || "");
  const E = ({ v, k, className = "" }: { v: string; k: keyof CV; className?: string }) =>
    editable ? <span contentEditable suppressContentEditableWarning className={`outline-none focus:bg-yellow-50 ${className}`} onBlur={(e) => onChange?.({ [k]: e.currentTarget.innerText } as any)}>{v}</span> : <span className={className}>{v}</span>;
  const H = ({ children }: { children: React.ReactNode }) => <h3 className={`mt-4 mb-1 text-xs font-bold uppercase tracking-wider ${classic ? "border-b border-black pb-0.5" : "text-[#f26b0f]"}`}>{children}</h3>;
  return (
    <article dir={rtl ? "rtl" : "ltr"} className={`print-area card !p-8 text-[13px] leading-6 ${classic ? "font-serif" : ""}`}>
      <header className={classic ? "text-center border-b-2 border-black pb-2" : "border-s-4 border-[#f26b0f] ps-3"}>
        <h2 className="text-2xl font-bold"><E v={cv.name} k="name" /></h2>
        <div className="text-muted"><E v={cv.headline} k="headline" /></div>
        <div className="text-xs">{cv.email}</div>
      </header>
      {cv.summary && (<><H>{rtl ? "نبذة" : "Summary"}</H><p><E v={cv.summary} k="summary" /></p></>)}
      <H>{rtl ? "التعليم" : "Education"}</H>
      {cv.education?.map((e, i) => <div key={i}><b>{e.degree}</b> — {e.school} <span className="float-end text-xs">{e.period}</span><div className="text-xs">{e.details}</div></div>)}
      {cv.skills?.length > 0 && (<><H>{rtl ? "المهارات" : "Skills"}</H><p>{cv.skills.join(" · ")}</p></>)}
      {cv.projects?.length > 0 && (<><H>{rtl ? "المشاريع" : "Projects"}</H>{cv.projects.map((p, i) => <div key={i} className="mb-1"><b>{p.title}</b>{p.description && <> — {p.description}</>}{p.bullets && <ul className="list-disc ps-5">{p.bullets.map((b, j) => <li key={j}>{b}</li>)}</ul>}</div>)}</>)}
      {cv.experience?.length > 0 && (<><H>{rtl ? "الخبرات" : "Experience"}</H>{cv.experience.map((x, i) => <div key={i} className="mb-1"><b>{x.title}</b>{x.org && ` — ${x.org}`} <span className="float-end text-xs">{x.period}</span>{x.bullets?.length > 0 && <ul className="list-disc ps-5">{x.bullets.map((b, j) => <li key={j}>{b}</li>)}</ul>}</div>)}</>)}
      {cv.coursework?.length > 0 && (<><H>{rtl ? "مقررات متميزة" : "Relevant coursework"}</H><p>{cv.coursework.join(" · ")}</p></>)}
      {cv.activities?.length > 0 && (<><H>{rtl ? "الأنشطة والتطوع" : "Activities & volunteering"}</H><ul className="list-disc ps-5">{cv.activities.map((a, i) => <li key={i}>{a}</li>)}</ul></>)}
    </article>
  );
}
