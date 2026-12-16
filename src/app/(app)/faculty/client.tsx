"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useT } from "@/components/providers";
import { Icon } from "@/components/icons";
import { Badge } from "@/components/ui";

const GRADES = ["", "A+", "A", "B+", "B", "C+", "C", "D+", "D", "F"];

export function SectionPicker({ sections, current }: { sections: { id: number; label: string; meta: string }[]; current: number }) {
  const router = useRouter();
  return (
    <div className="flex gap-2 overflow-x-auto pb-1">
      {sections.map((s) => (
        <button
          key={s.id}
          onClick={() => router.push(`/faculty?s=${s.id}`)}
          aria-current={s.id === current}
          className={`min-w-64 rounded-xl border p-3 text-start ${s.id === current ? "border-brand bg-brand-soft" : "border-line bg-surface"}`}
        >
          <div className="font-bold text-sm">{s.label}</div>
          <div className="text-xs text-muted">{s.meta}</div>
        </button>
      ))}
    </div>
  );
}

export function RosterRow({ r }: { r: any }) {
  const t = useT();
  const router = useRouter();
  const [absences, setAbsences] = useState<number>(r.absences ?? 0);
  const [grade, setGrade] = useState<string>(r.grade || "");
  const [saved, setSaved] = useState(false);
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState("");
  const [wellbeing, setWellbeing] = useState(false);
  const [sent, setSent] = useState(false);
  const dirty = absences !== (r.absences ?? 0) || grade !== (r.grade || "");
  const save = async () => {
    await fetch("/api/faculty", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ enrollment_id: r.enrollment_id, absences, grade }) });
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
    router.refresh();
  };
  const flag = async () => {
    await fetch("/api/faculty", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ student_id: r.student_id, note, course: r.course, wellbeing }) });
    setSent(true);
    setOpen(false);
  };
  return (
    <>
      <tr>
        <td>
          <div className="font-semibold">{r.display}</div>
          <div className="text-xs text-muted">{r.student_no} · {r.major_code} · L{r.level}</div>
        </td>
        <td><Badge tone={r.gpa < 2 ? "red" : r.gpa < 2.5 ? "amber" : "green"}>{r.gpa}</Badge></td>
        <td>
          <div className="flex items-center gap-1">
            <input
              type="number" min={0} max={30} value={absences}
              onChange={(e) => setAbsences(Number(e.target.value))}
              className="input !w-20 !py-1" aria-label={t("عدد الغياب", "Absences")}
            />
            <span className="text-xs text-muted">/30</span>
          </div>
          {absences >= 6 && <div className="text-[10px] text-red-600">{t("قريب من الحرمان", "near denial")}</div>}
        </td>
        <td>
          <select className="input !w-24 !py-1" value={grade} onChange={(e) => setGrade(e.target.value)} aria-label={t("التقدير", "Grade")}>
            {GRADES.map((g) => <option key={g} value={g}>{g || "—"}</option>)}
          </select>
        </td>
        <td className="whitespace-nowrap">
          {dirty && <button onClick={save} className="btn-primary !py-0.5 !px-3 text-xs me-1">{t("حفظ", "Save")}</button>}
          {saved && <Icon name="check" size={14} className="me-1 inline text-green-700" />}
          <button onClick={() => setOpen(!open)} className="btn-ghost !py-0.5 !px-3 text-xs">
            {sent ? t("أُبلغ المرشد", "Advisor notified") : t("أبلغ المرشد", "Flag to advisor")}
          </button>
        </td>
      </tr>
      {open && (
        <tr>
          <td colSpan={5} className="bg-paper">
            <div className="flex flex-wrap items-center gap-2">
              <input className="input flex-1 min-w-60" placeholder={t("ما الذي لاحظته؟ (مثال: غياب متكرر وتراجع في الاختبار الأول)", "What did you notice?")} value={note} onChange={(e) => setNote(e.target.value)} />
              <label className="flex items-center gap-1 text-xs"><input type="checkbox" checked={wellbeing} onChange={(e) => setWellbeing(e.target.checked)} /> {t("أبلغ الإرشاد النفسي أيضًا", "Notify counseling too")}</label>
              <button disabled={!note} onClick={flag} className="btn-primary !py-1">{t("إرسال", "Send")}</button>
            </div>
          </td>
        </tr>
      )}
    </>
  );
}
