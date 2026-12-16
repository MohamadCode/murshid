"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useT } from "@/components/providers";

const INTERESTS = ["الذكاء الاصطناعي", "تحليل البيانات", "برمجة", "التصميم", "رياضة", "تصوير", "تطوع", "توظيف", "ريادة الأعمال"];
const SLOTS = ["SUN-AM", "SUN-PM", "MON-AM", "MON-PM", "TUE-AM", "TUE-PM", "WED-AM", "WED-PM", "THU-AM", "THU-PM"];

export function ProfileForm({ s }: { s: any }) {
  const t = useT();
  const router = useRouter();
  const [f, setF] = useState(s);
  const [msg, setMsg] = useState("");
  const tog = (k: string, v: string) => setF({ ...f, [k]: f[k].includes(v) ? f[k].filter((x: string) => x !== v) : [...f[k], v] });
  const sw = (k: string, title: string, desc: string) => (
    <label className="flex items-start justify-between gap-4 border-b border-line py-3">
      <div><div className="font-semibold text-sm">{title}</div><div className="text-xs text-muted">{desc}</div></div>
      <input type="checkbox" className="mt-1 h-5 w-5 accent-[var(--color-brand)]" checked={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.checked })} />
    </label>
  );
  return (
    <section className="card">
      <h2 className="font-bold">{t("الموافقات (يمكن سحبها في أي وقت)", "Consents (revocable anytime)")}</h2>
      {sw("consent_wellbeing", t("مشاركة مؤشرات الإنذار المبكر مع مركز الإرشاد النفسي", "Share early-warning signals with counseling"), t("مؤشرات أكاديمية فقط، ولا يراها المرشد الأكاديمي أو غيره.", "Academic signals only; not visible to advisors or others."))}
      {sw("consent_matching", t("الظهور في مطابقات الزملاء والشركات", "Appear in peer & employer matching"), t("اسمك وأوقات فراغك ومهاراتك فقط، والتواصل داخل المنصة.", "Name, free time and skills only; in-platform contact."))}
      {sw("financial_need", t("الإفصاح عن حاجة مالية (سري)", "Declare financial need (confidential)"), t("يُستخدم لإظهار المنح المرتبطة، ويطلع عليه صندوق الطالب فقط.", "Used to show need-based aid; Student Fund only."))}
      <h3 className="mt-4 text-sm font-bold">{t("اهتماماتي", "Interests")}</h3>
      <div className="mt-1 flex flex-wrap gap-1">{INTERESTS.map((i) => <button key={i} onClick={() => tog("interests", i)} className={`chip ${f.interests.includes(i) ? "bg-ink text-paper" : "bg-gray-100"}`}>{i}</button>)}</div>
      <h3 className="mt-4 text-sm font-bold">{t("أوقات فراغي للمذاكرة الجماعية", "Free time for group study")}</h3>
      <div className="mt-1 flex flex-wrap gap-1">{SLOTS.map((i) => <button key={i} onClick={() => tog("free_slots", i)} className={`chip ${f.free_slots.includes(i) ? "bg-ink text-paper" : "bg-gray-100"}`} dir="ltr">{i}</button>)}</div>
      <h3 className="mt-4 text-sm font-bold">{t("أسلوب المذاكرة", "Study style")}</h3>
      <select className="input mt-1" value={f.study_style || ""} onChange={(e) => setF({ ...f, study_style: e.target.value })}>
        <option value="مجموعات صغيرة">{t("مجموعات صغيرة", "Small groups")}</option><option value="منفرد">{t("منفرد", "Solo")}</option><option value="نقاش وشرح">{t("نقاش وشرح", "Discussion")}</option>
      </select>
      <div className="mt-4 flex flex-wrap gap-2">
        <button onClick={async () => { await fetch("/api/profile", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(f) }); setMsg(""); router.refresh(); }} className="btn-primary">{t("حفظ", "Save")} {msg}</button>
      </div>
    </section>
  );
}
