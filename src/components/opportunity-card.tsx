"use client";
import { useState } from "react";
import { useT } from "./providers";
import { Badge, Progress } from "./ui";

const KIND: Record<string, [string, string]> = {
  coop: ["تدريب تعاوني", "Co-op"], summer: ["تدريب صيفي", "Summer"], course: ["دورة", "Course"], competition: ["مسابقة", "Competition"],
  hackathon: ["هاكاثون", "Hackathon"], workshop: ["ورشة", "Workshop"], volunteer: ["تطوع", "Volunteer"], job: ["وظيفة", "Job"],
};

export function OpportunityCard({ o, applied }: { o: any; applied?: boolean }) {
  const t = useT();
  const [done, setDone] = useState(!!applied);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const m = o.match;
  const apply = async () => {
    setBusy(true);
    setFailed(false);
    try {
      const r = await fetch("/api/opportunities/apply", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ opportunity_id: o.id }) });
      if (r.ok) setDone(true);
      else setFailed(true);
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="card !p-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="flex flex-wrap items-center gap-1"><Badge tone="blue">{t(...(KIND[o.kind] || [o.kind, o.kind]))}</Badge><span className="text-xs text-muted">{o.company_name}</span></div>
          <h3 className="mt-1 font-bold">{o.title}</h3>
          <div className="text-xs text-muted"> {o.city} ·  {o.duration} ·  {o.deadline}</div>
        </div>
        <div className="text-center min-w-16">
          <div className={`text-2xl font-bold ${m.score >= 75 ? "text-green-700" : m.score >= 50 ? "text-amber-600" : "text-muted"}`}>{m.score}%</div>
          <div className="text-[10px] text-muted">{t("تطابق", "match")}</div>
        </div>
      </div>
      <Progress value={m.score} tone={m.score >= 75 ? "green" : m.score >= 50 ? "amber" : "brand"} />
      <p className="mt-2 text-sm">{o.description}</p>
      <div className="mt-2 flex flex-wrap gap-1 text-xs">
        {m.have.map((s: string) => <Badge key={s} tone="green"> {s}</Badge>)}
        {m.missing.map((s: string) => <Badge key={s} tone="amber">+ {s}</Badge>)}
      </div>
      <ul className="mt-2 text-xs text-muted">{m.reasons.map((r: any, i: number) => <li key={i}>{r.ok ? "" : ""} {t(r.ar, r.en)}</li>)}</ul>
      <div className="mt-3 flex flex-wrap gap-2">
        <button disabled={done || busy} onClick={apply} className="btn-primary !py-1.5">
          {done ? t("تم التقديم/التسجيل", "Applied") : busy ? "…" : ["coop", "summer", "job"].includes(o.kind) ? t("قدّم بسيرتك الذاتية", "Apply with my CV") : t("سجّل", "Register")}
        </button>
        {o.url && <a href={o.url} target="_blank" rel="noreferrer" className="btn-ghost !py-1.5">{t("الرابط", "Link")}</a>}
      </div>
      {failed && <div role="alert" className="mt-2 text-sm text-red-600">{t("تعذّر إرسال الطلب، حاول مرة أخرى.", "Couldn't submit your application. Please try again.")}</div>}
    </div>
  );
}
