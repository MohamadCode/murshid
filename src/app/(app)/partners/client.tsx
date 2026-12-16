"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useT } from "@/components/providers";
import { Badge } from "@/components/ui";

export function PostOpportunity() {
  const t = useT();
  const router = useRouter();
  const init = { title: "", kind: "coop", majors: "CS, IS", min_gpa: "2.5", min_credits: "45", skills: "", city: "الرياض", duration: "", description: "", deadline: "", url: "" };
  const [f, setF] = useState<any>(init);
  const [msg, setMsg] = useState("");
  const inp = (k: string, label: string, type = "text") => <div><label className="label">{label}</label><input type={type} className="input" value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} /></div>;
  return (
    <section className="card space-y-2">
      <h2 className="font-bold">{t("نشر فرصة", "Post an opportunity")}</h2>
      {inp("title", t("المسمى", "Title"))}
      <div><label className="label">{t("النوع", "Type")}</label><select className="input" value={f.kind} onChange={(e) => setF({ ...f, kind: e.target.value })}>
        <option value="coop">{t("تدريب تعاوني", "Co-op")}</option><option value="summer">{t("تدريب صيفي", "Summer")}</option><option value="job">{t("وظيفة", "Job")}</option><option value="course">{t("دورة", "Course")}</option><option value="competition">{t("مسابقة", "Competition")}</option><option value="workshop">{t("ورشة", "Workshop")}</option>
      </select></div>
      <div className="grid grid-cols-2 gap-2">{inp("majors", t("التخصصات", "Majors"))}{inp("skills", t("المهارات", "Skills"))}</div>
      <div className="grid grid-cols-2 gap-2">{inp("min_gpa", t("أدنى معدل", "Min GPA"), "number")}{inp("min_credits", t("أدنى ساعات", "Min credits"), "number")}</div>
      <div className="grid grid-cols-2 gap-2">{inp("city", t("المدينة", "City"))}{inp("duration", t("المدة", "Duration"))}</div>
      {inp("deadline", t("آخر موعد", "Deadline"), "date")}
      <div><label className="label">{t("الوصف", "Description")}</label><textarea className="input" rows={3} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></div>
      <button disabled={!f.title || !f.deadline} onClick={async () => { const r = await fetch("/api/opportunities", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(f) }); const j = await r.json(); setMsg(t(`تم النشر وإشعار ${j.notified} طالب مطابق`, `Posted; ${j.notified} matching students notified`)); setF(init); router.refresh(); }} className="btn-primary w-full">{t("نشر", "Publish")}</button>
      {msg && <p className="text-sm text-green-700">{msg}</p>}
    </section>
  );
}

export function ApplicantRow({ a }: { a: any }) {
  const t = useT();
  const router = useRouter();
  const set = async (status: string) => { await fetch("/api/applications", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: a.id, status }) }); router.refresh(); };
  return (
    <tr>
      <td><div className="font-semibold">{a.display}</div><div className="text-xs text-muted">{a.major_code} · GPA {a.gpa} · {a.credits_done} cr</div><div className="text-[10px] text-muted">{a.skills.join(", ")}</div>{a.has_portfolio && <a className="text-xs text-brand" href={`/portfolio/${a.student_id}`} target="_blank">{t("السيرة", "Portfolio")}</a>}</td>
      <td className="text-xs">{a.title}</td>
      <td><Badge tone={a.match >= 75 ? "green" : "amber"}>{a.match}%</Badge></td>
      <td className="min-w-[8.5rem]">
        <select className="input !py-1 !px-2 text-xs w-full" value={a.status} onChange={(e) => set(e.target.value)} aria-label={t("الحالة", "Status")}>
          {["submitted", "shortlisted", "interview", "accepted", "rejected"].map((s) => <option key={s}>{s}</option>)}
        </select>
      </td>
    </tr>
  );
}
