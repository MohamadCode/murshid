"use client";
import { useState } from "react";
import { useT } from "@/components/providers";
import { Markdown } from "@/components/markdown";

export function Digest() {
  const t = useT();
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const load = async () => {
    setBusy(true);
    const r = await fetch("/api/digest");
    setText(await r.text());
    setBusy(false);
  };
  return (
    <section className="card">
      <div className="flex items-center justify-between">
        <h2 className="font-bold">{t("ملخصك الأسبوعي الذكي", "Your smart weekly digest")}</h2>
        <button onClick={load} disabled={busy} className="btn-ghost !py-1 text-xs">{busy ? "…" : text ? t("تحديث", "Refresh") : t("أنشئ الملخص", "Generate")}</button>
      </div>
      {text ? <div className="mt-2"><Markdown text={text} /></div> : <p className="mt-2 text-sm text-muted">{t("ملخص بما ينتظرك هذا الأسبوع: المواعيد، الفرص، ونصيحة مذاكرة مخصّصة.", "What's ahead this week: deadlines, opportunities and a tailored study tip.")}</p>}
    </section>
  );
}
