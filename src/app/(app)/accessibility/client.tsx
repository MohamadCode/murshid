"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useLang, useT } from "@/components/providers";
import { A11yDialog } from "@/components/shell";
import { Markdown } from "@/components/markdown";

export function A11ySettingsCard() {
  const t = useT();
  const [open, setOpen] = useState(false);
  return (
    <section className="card">
      <h2 className="font-bold">{t("إعدادات العرض", "Display settings")}</h2>
      <p className="text-sm text-muted mt-1">{t("حجم الخط، التباين العالي، تباعد مناسب لعسر القراءة، تقليل الحركة. تُحفظ على جهازك وتطبق على كل الصفحات.", "Text size, high contrast, dyslexia spacing, reduced motion. Saved on this device.")}</p>
      <button onClick={() => setOpen(true)} className="btn-primary mt-3">{t("فتح الإعدادات", "Open settings")}</button>
      <p className="mt-3 text-xs text-muted">{t("زر القراءة الصوتية أعلى كل صفحة · الإدخال الصوتي متاح في المساعد الذكي · المنصة تدعم التنقل بلوحة المفاتيح وقارئات الشاشة.", "Read-aloud button on every page · voice input in the assistant · keyboard and screen-reader friendly.")}</p>
      {open && <A11yDialog onClose={() => setOpen(false)} />}
    </section>
  );
}

export function AccommodationForm() {
  const t = useT();
  const router = useRouter();
  const kinds = [t("وقت إضافي في الاختبارات", "Extra exam time"), t("قاعة اختبار منفصلة/ميسّرة", "Separate/accessible exam room"), t("مدوّن ملاحظات", "Note-taker"), t("مواد بصيغة ميسّرة (طباعة كبيرة/صوتية)", "Accessible formats"), t("جهاز أو برنامج مساعد", "Assistive technology"), t("نقل محاضرة لقاعة بمصعد", "Move class to an accessible room"), t("أخرى", "Other")];
  const [kind, setKind] = useState(kinds[0]);
  const [details, setDetails] = useState("");
  const [done, setDone] = useState(false);
  return (
    <section className="card">
      <h2 className="font-bold mb-2">{t("طلب تسهيلات", "Request accommodation")}</h2>
      <select className="input mb-2" value={kind} onChange={(e) => setKind(e.target.value)}>{kinds.map((k) => <option key={k}>{k}</option>)}</select>
      <textarea className="input mb-2" rows={3} value={details} onChange={(e) => setDetails(e.target.value)} placeholder={t("التفاصيل (المقرر، الموعد، الاحتياج)", "Details (course, date, need)")} />
      <button disabled={done} onClick={async () => { await fetch("/api/accessibility", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ kind, details }) }); setDone(true); router.refresh(); }} className="btn-primary w-full">{done ? `${t("أُرسل لمركز ذوي الإعاقة", "Sent")}` : t("إرسال", "Submit")}</button>
    </section>
  );
}

export function ContentTool() {
  const t = useT();
  const lang = useLang();
  const [mode, setMode] = useState("describe");
  const [file, setFile] = useState<File | null>(null);
  const [text, setText] = useState("");
  const [out, setOut] = useState("");
  const [busy, setBusy] = useState(false);
  const run = async () => {
    setBusy(true);
    setOut("");
    const fd = new FormData();
    fd.set("mode", mode);
    fd.set("text", text);
    if (file) fd.set("file", file);
    const r = await fetch("/api/accessibility/describe", { method: "POST", body: fd });
    const reader = r.body!.getReader();
    const dec = new TextDecoder();
    let full = "";
    while (true) { const { done, value } = await reader.read(); if (done) break; full += dec.decode(value, { stream: true }); setOut(full); }
    setBusy(false);
  };
  const speak = () => { const u = new SpeechSynthesisUtterance(out.replace(/[*#_|]/g, "")); u.lang = lang === "ar" ? "ar-SA" : "en-US"; speechSynthesis.cancel(); speechSynthesis.speak(u); };
  return (
    <section className="card">
      <h2 className="font-bold">{t("اجعل المحتوى الدراسي ميسّرًا", "Make study content accessible")}</h2>
      <div className="mt-2 flex flex-wrap gap-1" role="radiogroup">
        {[["describe", t("وصف الصور والشرائح (نص بديل)", "Describe images & slides")], ["simplify", t("تبسيط لصعوبات التعلم", "Simplify for learning difficulties")], ["easy", t("نسخة سهلة القراءة", "Easy-read version")]].map(([k, l]) => (
          <button key={k} role="radio" aria-checked={mode === k} onClick={() => setMode(k)} className={`chip ${mode === k ? "bg-ink text-paper" : "bg-gray-100"}`}>{l}</button>
        ))}
      </div>
      <div className="mt-3 grid gap-2 md:grid-cols-2">
        <label className="rounded-xl border border-dashed border-line p-4 text-center text-sm cursor-pointer hover:border-brand">
           {file ? file.name : t("ارفع صورة أو PDF (حتى 8MB)", "Upload image or PDF (≤ 8MB)")}
          <input type="file" accept="image/*,application/pdf" className="sr-only" onChange={(e) => setFile(e.target.files?.[0] || null)} />
        </label>
        <textarea className="input" rows={3} value={text} onChange={(e) => setText(e.target.value)} placeholder={t("أو الصق نصًا هنا", "…or paste text")} />
      </div>
      <div className="mt-2 flex gap-2">
        <button disabled={busy || (!file && !text)} onClick={run} className="btn-primary">{busy ? "…" : t("حوّل", "Convert")}</button>
        {out && <button onClick={speak} className="btn-ghost">{t("استمع", "Listen")}</button>}
      </div>
      {out && <div className="mt-3 max-h-[28rem] overflow-y-auto rounded-xl bg-paper p-3"><Markdown text={out} /></div>}
    </section>
  );
}
