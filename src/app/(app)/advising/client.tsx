"use client";
import { useState } from "react";
import { useT } from "@/components/providers";
import { Markdown } from "@/components/markdown";
import { streamPost } from "@/components/stream-chat";
import { Icon } from "@/components/icons";

const GP: Record<string, number> = { "A+": 4, A: 3.75, "B+": 3.5, B: 3, "C+": 2.5, C: 2, "D+": 1.5, D: 1, F: 0 };

export function WhatIf({ gpa, credits }: { gpa: number; credits: number }) {
  const t = useT();
  const [rows, setRows] = useState([{ credits: 3, grade: "B" }, { credits: 3, grade: "B" }, { credits: 3, grade: "B+" }, { credits: 3, grade: "C+" }]);
  const [target, setTarget] = useState(2.75);
  const C = rows.reduce((a, r) => a + r.credits, 0);
  const P = rows.reduce((a, r) => a + r.credits * GP[r.grade], 0);
  const newGpa = (gpa * credits + P) / (credits + C);
  const required = (target * (credits + C) - gpa * credits) / C;
  return (
    <section className="card">
      <h2 className="font-bold mb-2">{t("حاسبة «ماذا لو؟»", "What-if calculator")}</h2>
      <p className="text-xs text-muted mb-2">{t(`معدلك الحالي ${gpa} على ${credits} ساعة`, `Current GPA ${gpa} over ${credits} credits`)}</p>
      {rows.map((r, i) => (
        <div key={i} className="mb-1 flex gap-2">
          <input type="number" min={1} max={6} className="input !w-20" value={r.credits} onChange={(e) => setRows(rows.map((x, j) => (j === i ? { ...x, credits: Number(e.target.value) || 0 } : x)))} aria-label={t("الساعات", "Credits")} />
          <select className="input" value={r.grade} onChange={(e) => setRows(rows.map((x, j) => (j === i ? { ...x, grade: e.target.value } : x)))} aria-label={t("التقدير", "Grade")}>
            {Object.keys(GP).map((g) => <option key={g}>{g}</option>)}
          </select>
          <button onClick={() => setRows(rows.filter((_, j) => j !== i))} className="btn-ghost !px-2" aria-label={t("حذف", "Remove")}><Icon name="close" size={14} /></button>
        </div>
      ))}
      <button onClick={() => setRows([...rows, { credits: 3, grade: "B" }])} className="btn-ghost !py-1 text-xs mb-3">+ {t("مقرر", "Course")}</button>
      <div className="rounded-xl bg-paper p-3">
        <div className="text-sm">{t("المعدل المتوقع:", "Projected GPA:")} <b className="text-xl text-brand">{newGpa.toFixed(2)}</b></div>
        <div className="mt-2 flex items-center gap-2 text-sm">
          <label htmlFor="tg">{t("هدفي:", "Target:")}</label>
          <input id="tg" type="number" step={0.05} min={0} max={4} className="input !w-24" value={target} onChange={(e) => setTarget(Number(e.target.value))} />
        </div>
        <div className="mt-2 text-sm">
          {required > 4 ? <span className="text-red-600">{t(`غير ممكن هذا الفصل (تحتاج ${required.toFixed(2)}). وزّع الهدف على فصلين.`, `Not possible this term (needs ${required.toFixed(2)}). Spread over two terms.`)}</span>
            : required <= 0 ? <span className="text-green-700">{t("ستحقق هدفك بسهولة", "You'll reach it easily")}</span>
            : <span>{t(`تحتاج متوسط ${required.toFixed(2)} نقطة في ${C} ساعة (≈ ${Object.entries(GP).find(([, v]) => v >= required)?.[0] || "A+"})`, `You need an average of ${required.toFixed(2)} over ${C} credits`)}</span>}
        </div>
      </div>
    </section>
  );
}

export function ExplainPlan() {
  const t = useT();
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <div className="mt-3">
      <button disabled={busy} onClick={async () => { setBusy(true); await streamPost("/api/advising/explain", {}, setText); setBusy(false); }} className="btn-dark !py-1.5 text-xs">{t("اشرح لي خطتي ونصائح لتحسين وضعي", "Explain my plan & how to improve")}</button>
      {text && <div className="mt-3 rounded-xl bg-paper p-3"><Markdown text={text} /></div>}
    </div>
  );
}

export function BookButton() {
  const t = useT();
  const [done, setDone] = useState(false);
  return (
    <button
      disabled={done}
      onClick={async () => { await fetch("/api/appointments", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ kind: "advising" }) }); setDone(true); }}
      className="btn-ghost"
    >
      {done ? `${t("أُرسل الطلب", "Requested")}` : `${t("احجز موعدًا مع مرشدي", "Book my advisor")}`}
    </button>
  );
}
