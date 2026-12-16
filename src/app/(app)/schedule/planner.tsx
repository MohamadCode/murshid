"use client";
import { useEffect, useState } from "react";
import { useLang, useT } from "@/components/providers";
import { Icon } from "@/components/icons";
import { ScheduleGrid } from "@/components/schedule-grid";
import { Badge } from "@/components/ui";
import Link from "next/link";

const DAYS = ["SUN", "MON", "TUE", "WED", "THU"];
const fmt = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;

export function Planner({ offered, initial, recommended }: { offered: any[]; initial: string[]; recommended: string[] }) {
  const t = useT();
  const lang = useLang();
  const [sel, setSel] = useState<string[]>(initial);
  const [noBefore, setNoBefore] = useState("");
  const [noAfter, setNoAfter] = useState("");
  const [freeDays, setFreeDays] = useState<string[]>([]);
  const [res, setRes] = useState<any>(null);
  const [tab, setTab] = useState(0);
  const [busy, setBusy] = useState(false);
  const [watched, setWatched] = useState(false);
  const dn: Record<string, string> = { SUN: t("الأحد", "Sun"), MON: t("الاثنين", "Mon"), TUE: t("الثلاثاء", "Tue"), WED: t("الأربعاء", "Wed"), THU: t("الخميس", "Thu") };
  const toMin = (s: string) => (s ? Number(s.split(":")[0]) * 60 + Number(s.split(":")[1] || 0) : undefined);
  const run = async () => {
    setBusy(true);
    const r = await fetch("/api/schedule", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ courses: sel, prefs: { noBefore: toMin(noBefore), noAfter: toMin(noAfter), freeDays } }) });
    setRes(await r.json());
    setTab(0);
    setBusy(false);
  };
  useEffect(() => { if (initial.length) run(); }, []); // eslint-disable-line
  const opt = res?.options?.[tab];
  const credits = offered.filter((o) => sel.includes(o.code)).reduce((a, o) => a + o.credits, 0);
  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <section className="card">
        <h2 className="font-bold mb-2"><span className="step">١</span>{t("اختر المواد", "Choose courses")} <span className="text-xs text-muted">({credits} {t("ساعة", "cr")})</span></h2>
        <ul className="max-h-80 overflow-y-auto divide-y divide-line">
          {offered.map((o) => (
            <li key={o.code}>
              <label className="flex items-center gap-2 py-1.5 text-sm cursor-pointer">
                <input type="checkbox" checked={sel.includes(o.code)} onChange={(e) => setSel(e.target.checked ? [...sel, o.code] : sel.filter((c) => c !== o.code))} />
                <span className="flex-1"><b>{o.code}</b> {lang === "ar" ? o.name_ar : o.name_en}{recommended.includes(o.code) && <span className="ms-1 text-brand" title={t("مقترح لك", "Recommended")}><Icon name="star" size={13} /></span>}</span>
                <span className="text-[11px] text-muted">{o.sections} {t("شعب", "sec")} · {o.seats} {t("مقعد", "seats")}</span>
              </label>
            </li>
          ))}
        </ul>
        <h2 className="font-bold mt-4 mb-2"><span className="step">٢</span>{t("تفضيلاتك", "Preferences")}</h2>
        <div className="grid grid-cols-2 gap-2">
          <div><label className="label">{t("لا محاضرات قبل", "No classes before")}</label><input type="time" className="input" value={noBefore} onChange={(e) => setNoBefore(e.target.value)} /></div>
          <div><label className="label">{t("لا محاضرات بعد", "No classes after")}</label><input type="time" className="input" value={noAfter} onChange={(e) => setNoAfter(e.target.value)} /></div>
        </div>
        <div className="label mt-2">{t("أيام أريدها فارغة", "Days off")}</div>
        <div className="flex flex-wrap gap-1">
          {DAYS.map((d) => (
            <button key={d} onClick={() => setFreeDays(freeDays.includes(d) ? freeDays.filter((x) => x !== d) : [...freeDays, d])} className={`chip ${freeDays.includes(d) ? "bg-ink text-paper" : "bg-gray-100"}`}>{dn[d]}</button>
          ))}
        </div>
        <button onClick={run} disabled={busy || !sel.length} className="btn-primary w-full mt-4">{busy ? "…" : t("ابحث عن جداول بدون تعارض", "Find clash-free timetables")}</button>
      </section>
      <section className="card lg:col-span-2">
        {!res ? <p className="text-sm text-muted">{t("اختر المواد ثم اضغط بحث.", "Select courses and search.")}</p> : (
          <>
            <div className="mb-3 space-y-1">
              {res.problems.map((p: any, i: number) => (
                <div key={i} className="rounded-lg bg-red-50 p-2 text-sm text-red-800 flex flex-wrap items-center justify-between gap-2">
                  <span>{t(p.ar, p.en)}</span>
                  {p.kind === "full" && <button disabled={watched} onClick={async () => { await fetch("/api/schedule/watch", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ section_ids: p.sections }) }); setWatched(true); }} className="btn-ghost !py-0.5 text-xs">{watched ? "" : `${t("نبّهني عند توفر مقعد", "Alert me")}`}</button>}
                </div>
              ))}
              {res.warnings.map((w: any, i: number) => <div key={i} className="rounded-lg bg-amber-50 p-2 text-sm text-amber-900">{t(w.ar, w.en)}</div>)}
            </div>
            {res.options.length === 0 ? <p className="text-sm">{t("لا توجد جداول ممكنة بهذه الاختيارات.", "No feasible timetable with these choices.")}</p> : (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <div className="flex gap-1" role="tablist">
                    {res.options.map((o: any, i: number) => (
                      <button key={i} role="tab" aria-selected={tab === i} onClick={() => setTab(i)} className={tab === i ? "btn-dark !py-1" : "btn-ghost !py-1"}>{t(`الخيار ${i + 1}`, `Option ${i + 1}`)}{i === 0 && <Icon name="star" size={13} className="ms-1 inline" />}</button>
                    ))}
                  </div>
                  <div className="flex gap-2 text-xs text-muted items-center">
                    <span>{t(`${opt.days} أيام دوام`, `${opt.days} days on campus`)}</span>·<span>{t(`فراغات ${opt.gaps} د`, `${opt.gaps} min gaps`)}</span>
                    <a className="btn-ghost !py-1" href={`/api/schedule/ics?ids=${opt.sections.map((s: any) => s.id).join(",")}`}>{t("تصدير للتقويم", "Export .ics")}</a>
                  </div>
                </div>
                <ScheduleGrid sections={opt.sections} />
                {opt.notes.length > 0 && <ul className="mt-3 text-xs text-amber-800 space-y-0.5">{opt.notes.map((n: any, i: number) => <li key={i}>{t(n.ar, n.en)}</li>)}</ul>}
                <div className="overflow-x-auto mt-3">
                  <table className="table">
                    <thead><tr><th>{t("المقرر", "Course")}</th><th>{t("الشعبة", "Sec")}</th><th>{t("الأيام", "Days")}</th><th>{t("الوقت", "Time")}</th><th>{t("القاعة", "Room")}</th><th>{t("المحاضر", "Instructor")}</th><th>{t("المقاعد", "Seats")}</th></tr></thead>
                    <tbody>{opt.sections.map((s: any) => (
                      <tr key={s.id}><td><b>{s.course_code}</b></td><td>{s.section_no}</td><td>{s.days.map((d: string) => dn[d]).join("، ")}</td><td dir="ltr" className="text-start">{fmt(s.start_min)}–{fmt(s.end_min)}</td><td><Link className="text-brand" href={`/map?b=${s.building_code}&r=${s.room_no}`}>{s.building_code}-{s.room_no}</Link></td><td>{s.instructor}</td><td><Badge tone={s.capacity - s.enrolled <= 2 ? "red" : "green"}>{s.capacity - s.enrolled}</Badge></td></tr>
                    ))}</tbody>
                  </table>
                </div>
                <p className="mt-2 text-[11px] text-muted">{t(`فحص النظام ${res.totalCombinations} تركيبة صالحة.`, `The solver evaluated ${res.totalCombinations} valid combinations.`)}</p>
              </>
            )}
          </>
        )}
      </section>
    </div>
  );
}
