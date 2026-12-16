"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useT } from "@/components/providers";
import { Markdown } from "@/components/markdown";
import { streamPost } from "@/components/stream-chat";

export function ApplyBox({ id, applied }: { id: number; applied: boolean }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const [story, setStory] = useState("");
  const [letter, setLetter] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(applied);
  return (
    <div className="mt-3 border-t border-line pt-3">
      {done ? <span className="text-sm text-green-700">{t("تم التقديم", "Applied")}</span> : !open ? (
        <button onClick={() => setOpen(true)} className="btn-primary !py-1.5">{t("قدّم الآن", "Apply")}</button>
      ) : (
        <div className="space-y-2">
          <textarea className="input" rows={3} placeholder={t("اكتب باختصار قصتك ولماذا تستحق المنحة (بكلماتك)", "Briefly, your story and why you deserve it (your words)")} value={story} onChange={(e) => setStory(e.target.value)} />
          <div className="flex flex-wrap gap-2">
            <button disabled={busy} onClick={async () => { setBusy(true); await streamPost("/api/scholarships/letter", { scholarship_id: id, story }, setLetter); setBusy(false); }} className="btn-dark !py-1.5 text-xs">{t("ساعدني في خطاب الدافع", "Help me draft a motivation letter")}</button>
            <button onClick={async () => { await fetch("/api/scholarships/apply", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ scholarship_id: id, details: letter || story }) }); setDone(true); }} className="btn-primary !py-1.5">{t("إرسال الطلب", "Submit")}</button>
          </div>
          {letter && <div className="rounded-lg bg-paper p-3"><Markdown text={letter} /></div>}
        </div>
      )}
    </div>
  );
}

export function EmergencyAid() {
  const t = useT();
  const [details, setDetails] = useState("");
  const [done, setDone] = useState(false);
  return (
    <section className="card !border-red-200">
      <h2 className="font-bold">{t("طلب إعانة طارئة", "Emergency aid request")}</h2>
      <p className="text-xs text-muted mb-2">{t("لظروف مفاجئة (سكن، مواصلات، علاج…). يُرسل مباشرة لعمادة شؤون الطلاب بسرية.", "For sudden hardship. Sent confidentially to Student Affairs.")}</p>
      {done ? <p className="text-sm text-green-700">{t("وصل طلبك", "Received")}</p> : (
        <>
          <textarea className="input" rows={3} value={details} onChange={(e) => setDetails(e.target.value)} placeholder={t("صف الحالة باختصار", "Describe briefly")} />
          <button disabled={!details} onClick={async () => { await fetch("/api/scholarships/apply", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ kind: "emergency", details }) }); setDone(true); }} className="btn-primary w-full mt-2 !bg-red-600">{t("إرسال", "Send")}</button>
        </>
      )}
    </section>
  );
}

export function AddScholarship() {
  const t = useT();
  const router = useRouter();
  const init = { name_ar: "", name_en: "", provider: "", kind: "internal", amount: "", deadline: "", min_gpa: "0", majors: "", min_level: "1", max_level: "10", need_based: false, description_ar: "", documents: "" };
  const [f, setF] = useState<any>(init);
  const inp = (k: string, label: string, type = "text") => <div><label className="label">{label}</label><input type={type} className="input" value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} /></div>;
  return (
    <section className="card space-y-2">
      <h2 className="font-bold">{t("إضافة منحة", "Add scholarship")}</h2>
      {inp("name_ar", t("الاسم بالعربية", "Arabic name"))}{inp("name_en", t("الاسم بالإنجليزية", "English name"))}{inp("provider", t("الجهة", "Provider"))}
      <div className="grid grid-cols-2 gap-2">{inp("amount", t("القيمة", "Amount"))}{inp("deadline", t("آخر موعد", "Deadline"), "date")}</div>
      <div className="grid grid-cols-3 gap-2">{inp("min_gpa", t("أدنى معدل", "Min GPA"), "number")}{inp("min_level", t("من مستوى", "Min level"), "number")}{inp("max_level", t("إلى مستوى", "Max level"), "number")}</div>
      {inp("majors", t("التخصصات (CS, IS…) فارغ = الكل", "Majors (empty = all)"))}{inp("documents", t("المستندات (بفواصل)", "Documents (comma)"))}
      <div><label className="label">{t("الوصف", "Description")}</label><textarea className="input" value={f.description_ar} onChange={(e) => setF({ ...f, description_ar: e.target.value })} /></div>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.need_based} onChange={(e) => setF({ ...f, need_based: e.target.checked })} />{t("تعتمد على الحاجة المالية", "Need-based")}</label>
      <button disabled={!f.name_ar || !f.deadline} onClick={async () => { await fetch("/api/scholarships", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(f) }); setF(init); router.refresh(); }} className="btn-primary w-full">{t("حفظ", "Save")}</button>
    </section>
  );
}
