"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useT } from "@/components/providers";
import { Card, Badge, Empty } from "@/components/ui";

const GRADES = ["A+", "A", "B+", "B", "C+", "C", "D+", "D", "F"];
const STATUS: [string, string, string][] = [
  ["completed", "مجتاز", "Passed"],
  ["failed", "راسب", "Failed"],
  ["in_progress", "مسجَّل حاليًا", "In progress"],
];
const KINDS: [string, string, string][] = [
  ["course", "دورة تدريبية", "Course"],
  ["competition", "مسابقة", "Competition"],
  ["workshop", "ورشة", "Workshop"],
  ["volunteer", "تطوع", "Volunteering"],
  ["coop", "تدريب تعاوني", "Co-op"],
  ["job", "عمل", "Job"],
];

type Row = { id: number; course_code: string; term: string; grade: string; status: string; name: string; credits: number };
type Act = { kind: string; title: string; org: string; date: string; note: string };

async function send(method: string, url: string, body?: unknown) {
  const r = await fetch(url, {
    method,
    headers: { "Content-Type": "application/json" },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const d = await r.json().catch(() => ({}));
  return r.ok ? { ok: true as const, d } : { ok: false as const, error: d?.error || `خطأ ${r.status}` };
}

export function StudentEditor({
  studentId, profile, gpa, credits, rows, activities, courses,
}: {
  studentId: number;
  profile: any; gpa: number; credits: number;
  rows: Row[]; activities: Act[];
  courses: { code: string; name: string; level: number }[];
}) {
  const t = useT();
  const router = useRouter();
  const [err, setErr] = useState("");
  const [msg, setMsg] = useState("");
  const [p, setP] = useState(profile);
  const [acts, setActs] = useState<Act[]>(activities);
  const [draft, setDraft] = useState({ course_code: courses[0]?.code || "", term: "", grade: "A", status: "completed" });

  const flash = (m: string) => { setMsg(m); setErr(""); setTimeout(() => setMsg(""), 2500); router.refresh(); };

  const saveProfile = async () => {
    const r = await send("PATCH", "/api/admin/student", { student_id: studentId, profile: p });
    r.ok ? flash(t("حُفظت بيانات الطالب.", "Profile saved.")) : setErr(r.error);
  };

  const saveRow = async (row: Partial<Row>) => {
    const r = await send("PATCH", "/api/admin/student", { student_id: studentId, enrollment: row });
    r.ok ? flash(t(`تم الحفظ — المعدل الآن ${r.d.gpa}`, `Saved — GPA is now ${r.d.gpa}`)) : setErr(r.error);
  };

  const removeRow = async (id: number) => {
    const r = await send("DELETE", `/api/admin/student?enrollment=${id}&student=${studentId}`);
    r.ok ? flash(t(`حُذف المقرر — المعدل الآن ${r.d.gpa}`, `Removed — GPA is now ${r.d.gpa}`)) : setErr(r.error);
  };

  const saveActs = async (next: Act[]) => {
    setActs(next);
    const r = await send("PATCH", "/api/admin/student", { student_id: studentId, activities: next });
    if (!r.ok) setErr(r.error);
  };

  return (
    <div className="space-y-4">
      {msg && <div className="rounded-xl bg-ok-soft px-3 py-2 text-sm font-semibold text-ok"> {msg}</div>}
      {err && <div role="alert" className="rounded-xl bg-bad-soft px-3 py-2 text-sm text-bad">{err}</div>}

      <div className="grid gap-4 lg:grid-cols-3">
        <Card title={t("المحصّلة", "Computed totals")}>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <div className="label">{t("المعدل التراكمي", "GPA")}</div>
              <div className="text-3xl font-bold tabular-nums text-brand">{gpa.toFixed(2)}</div>
            </div>
            <div>
              <div className="label">{t("الساعات المنجزة", "Earned credits")}</div>
              <div className="text-3xl font-bold tabular-nums">{credits}</div>
            </div>
          </div>
          <p className="mt-3 text-xs leading-6 text-muted">
            {t("لا يمكن تحرير هذين الرقمين مباشرة — يتغيّران فور تعديل أي تقدير في الجدول.", "These two are not directly editable; they change the moment a grade below changes.")}
          </p>
        </Card>

        <Card className="lg:col-span-2" title={t("بيانات الطالب", "Student profile")}>
          <div className="grid gap-3 sm:grid-cols-3">
            <L label={t("المستوى", "Level")}>
              <select className="input" value={p.level} onChange={(e) => setP({ ...p, level: Number(e.target.value) })}>
                {[1,2,3,4,5,6,7].map((n) => <option key={n} value={n}>{t(`المستوى ${n}`, `Level ${n}`)}</option>)}
              </select>
            </L>
            <L label={t("الحد الأعلى للساعات", "Max credits")}>
              <input className="input" inputMode="numeric" value={p.max_credits}
                onChange={(e) => setP({ ...p, max_credits: Number(e.target.value.replace(/\D/g, "")) || 0 })} />
            </L>
            <L label={t("نسبة الحضور", "Attendance")}>
              <input className="input" value={p.attendance_rate}
                onChange={(e) => setP({ ...p, attendance_rate: e.target.value })} placeholder="0.95" dir="ltr" />
            </L>
            <L label={t("الإنذارات الأكاديمية", "Academic warnings")}>
              <input className="input" inputMode="numeric" value={p.warnings}
                onChange={(e) => setP({ ...p, warnings: Number(e.target.value.replace(/\D/g, "")) || 0 })} />
            </L>
            <L label={t("معدل الفصل السابق", "Previous GPA")}>
              <input className="input" value={p.prev_gpa} dir="ltr"
                onChange={(e) => setP({ ...p, prev_gpa: e.target.value })} placeholder="3.20" />
            </L>
            <L label={t("الهدف المهني", "Career goal")}>
              <input className="input" value={p.career_goal} onChange={(e) => setP({ ...p, career_goal: e.target.value })} />
            </L>
          </div>
          <L label={t("المهارات (افصل بفاصلة)", "Skills (comma separated)")}>
            <input className="input" value={(p.skills || []).join("، ")}
              onChange={(e) => setP({ ...p, skills: e.target.value.split(/[,،]/).map((x) => x.trim()).filter(Boolean) })} />
          </L>
          <div className="mt-3 flex flex-wrap items-center gap-4">
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" className="h-4 w-4 accent-[var(--color-brand)]" checked={!!p.financial_need}
                onChange={(e) => setP({ ...p, financial_need: e.target.checked })} />
              {t("حالة احتياج مالي", "Financial need")}
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" className="h-4 w-4 accent-[var(--color-brand)]"
                checked={Object.keys(p.accessibility || {}).length > 0}
                onChange={(e) => setP({ ...p, accessibility: e.target.checked ? { registered: true } : {} })} />
              {t("مسجَّل في مركز خدمات ذوي الإعاقة", "Registered with disability services")}
            </label>
            <button onClick={saveProfile} className="btn-primary ms-auto">{t("حفظ البيانات", "Save profile")}</button>
          </div>
        </Card>
      </div>

      <Card title={t("السجل الأكاديمي", "Transcript")}>
        <div className="mb-3 grid gap-2 rounded-xl border border-line bg-paper p-3 sm:grid-cols-5">
          <select className="input sm:col-span-2" value={draft.course_code}
            onChange={(e) => setDraft({ ...draft, course_code: e.target.value })} aria-label={t("المقرر", "Course")}>
            {courses.map((c) => <option key={c.code} value={c.code}>{c.code} — {c.name}</option>)}
          </select>
          <input className="input" value={draft.term} onChange={(e) => setDraft({ ...draft, term: e.target.value })}
            placeholder={t("الفصل مثل 2026-FA", "Term e.g. 2026-FA")} dir="ltr" aria-label={t("الفصل", "Term")} />
          <select className="input" value={draft.status} onChange={(e) => setDraft({ ...draft, status: e.target.value })} aria-label={t("الحالة", "Status")}>
            {STATUS.map(([v, ar, en]) => <option key={v} value={v}>{t(ar, en)}</option>)}
          </select>
          <div className="flex gap-2">
            <select className="input" value={draft.grade} disabled={draft.status === "in_progress"}
              onChange={(e) => setDraft({ ...draft, grade: e.target.value })} aria-label={t("التقدير", "Grade")}>
              {GRADES.map((g) => <option key={g} value={g}>{g}</option>)}
            </select>
            <button onClick={() => saveRow(draft)} className="btn-primary shrink-0">{t("أضف", "Add")}</button>
          </div>
        </div>

        {rows.length === 0 ? (
          <Empty icon="cap">{t("لا توجد مقررات مسجّلة لهذا الطالب بعد.", "No courses recorded for this student yet.")}</Empty>
        ) : (
          <div className="overflow-x-auto">
            <table className="table">
              <thead>
                <tr>
                  <th>{t("المقرر", "Course")}</th><th>{t("الفصل", "Term")}</th>
                  <th>{t("الحالة", "Status")}</th><th>{t("التقدير", "Grade")}</th>
                  <th>{t("الساعات", "Cr")}</th><th></th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => <TranscriptRow key={r.id} r={r} onSave={saveRow} onDelete={removeRow} />)}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Card title={t("الدورات والمسابقات والأنشطة", "Courses, competitions and activities")}>
        <ActivityEditor acts={acts} onChange={saveActs} />
      </Card>
    </div>
  );
}

function TranscriptRow({ r, onSave, onDelete }: { r: Row; onSave: (x: any) => void; onDelete: (id: number) => void }) {
  const t = useT();
  const [v, setV] = useState({ grade: r.grade, status: r.status, term: r.term });
  const dirty = v.grade !== r.grade || v.status !== r.status || v.term !== r.term;
  return (
    <tr>
      <td><b>{r.course_code}</b><div className="text-2xs text-muted">{r.name}</div></td>
      <td>
        <input className="input !py-1 !text-xs" dir="ltr" value={v.term} onChange={(e) => setV({ ...v, term: e.target.value })}
          aria-label={t("الفصل", "Term")} />
      </td>
      <td>
        <select className="input !py-1 !text-xs" value={v.status} onChange={(e) => setV({ ...v, status: e.target.value })}
          aria-label={t("الحالة", "Status")}>
          {STATUS.map(([val, ar, en]) => <option key={val} value={val}>{t(ar, en)}</option>)}
        </select>
      </td>
      <td>
        {v.status === "in_progress" ? (
          <span className="text-xs text-muted">—</span>
        ) : (
          <select className="input !py-1 !text-xs" value={v.grade || "A"} onChange={(e) => setV({ ...v, grade: e.target.value })}
            aria-label={t("التقدير", "Grade")}>
            {GRADES.map((g) => <option key={g} value={g}>{g}</option>)}
          </select>
        )}
      </td>
      <td className="text-xs tabular-nums">{r.credits}</td>
      <td>
        <div className="flex gap-1">
          {dirty && (
            <button onClick={() => onSave({ id: r.id, course_code: r.course_code, ...v })} className="btn-primary !min-h-0 !px-2 !py-1 text-2xs">
              {t("حفظ", "Save")}
            </button>
          )}
          <button onClick={() => onDelete(r.id)} className="text-2xs text-bad">{t("حذف", "Delete")}</button>
        </div>
      </td>
    </tr>
  );
}

function ActivityEditor({ acts, onChange }: { acts: Act[]; onChange: (a: Act[]) => void }) {
  const t = useT();
  const [d, setD] = useState<Act>({ kind: "course", title: "", org: "", date: "", note: "" });
  return (
    <>
      <div className="mb-3 grid gap-2 rounded-xl border border-line bg-paper p-3 sm:grid-cols-5">
        <select className="input" value={d.kind} onChange={(e) => setD({ ...d, kind: e.target.value })} aria-label={t("النوع", "Kind")}>
          {KINDS.map(([v, ar, en]) => <option key={v} value={v}>{t(ar, en)}</option>)}
        </select>
        <input className="input sm:col-span-2" value={d.title} onChange={(e) => setD({ ...d, title: e.target.value })}
          placeholder={t("العنوان", "Title")} aria-label={t("العنوان", "Title")} />
        <input className="input" value={d.org} onChange={(e) => setD({ ...d, org: e.target.value })}
          placeholder={t("الجهة", "Organisation")} aria-label={t("الجهة", "Organisation")} />
        <div className="flex gap-2">
          <input className="input" value={d.date} onChange={(e) => setD({ ...d, date: e.target.value })}
            placeholder="2026" dir="ltr" aria-label={t("التاريخ", "Date")} />
          <button
            disabled={!d.title.trim()}
            onClick={() => { onChange([...acts, d]); setD({ kind: "course", title: "", org: "", date: "", note: "" }); }}
            className="btn-primary shrink-0"
          >
            {t("أضف", "Add")}
          </button>
        </div>
      </div>
      {acts.length === 0 ? (
        <Empty icon="award">{t("لم تُسجَّل أنشطة بعد.", "No activities recorded yet.")}</Empty>
      ) : (
        <ul className="space-y-2">
          {acts.map((a, i) => (
            <li key={i} className="flex items-start justify-between gap-3 rounded-xl border border-line p-2.5 text-sm">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone="brand">{t(...(KINDS.find((k) => k[0] === a.kind)?.slice(1, 3) as [string, string]))}</Badge>
                  <b className="truncate">{a.title}</b>
                </div>
                <div className="mt-0.5 text-xs text-muted">{[a.org, a.date].filter(Boolean).join(" · ")}</div>
              </div>
              <button onClick={() => onChange(acts.filter((_, k) => k !== i))} className="shrink-0 text-2xs text-bad">
                {t("حذف", "Delete")}
              </button>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function L({ label, children }: { label: string; children: React.ReactNode }) {
  return <div><div className="label">{label}</div>{children}</div>;
}
