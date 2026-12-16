"use client";
import { useState } from "react";
import { useT } from "@/components/providers";
import { Icon } from "@/components/icons";
import { Badge, Progress } from "@/components/ui";

type Course = {
  code: string; name: string; name_other: string; credits: number; prereqs: string[];
  summer: boolean; coop: boolean; review: string | null; state: string; missing: string[];
};
type Level = { level: number; label: [string, string]; courses: Course[] };

const STATE: Record<string, { ar: string; en: string; ring: string; chip: string }> = {
  passed:  { ar: "مجتازة",  en: "Passed",      ring: "border-green-300 bg-green-50",  chip: "bg-green-600" },
  current: { ar: "مسجَّلة", en: "In progress",  ring: "border-blue-300 bg-blue-50",    chip: "bg-blue-600" },
  failed:  { ar: "متعثّرة", en: "Failed",       ring: "border-red-300 bg-red-50",      chip: "bg-red-600" },
  open:    { ar: "متاحة",   en: "Available",    ring: "border-brand bg-paper",         chip: "bg-brand" },
  locked:  { ar: "مقفلة",   en: "Locked",       ring: "border-line bg-surface",          chip: "bg-gray-300" },
};

export function PlanBoard({
  levels, doneCredits, totalCredits, summerRule,
}: { levels: Level[]; doneCredits: number; totalCredits: number; summerRule: string }) {
  const t = useT();
  const [focus, setFocus] = useState<string | null>(null);

  const all = levels.flatMap((l) => l.courses);
  const unlockedBy = (code: string) => all.filter((c) => c.prereqs.includes(code)).map((c) => c.code);
  const related = (c: Course) =>
    focus === null ? "" :
    focus === c.code ? "ring-2 ring-brand" :
    all.find((x) => x.code === focus)?.prereqs.includes(c.code) ? "ring-2 ring-amber-400" :
    c.prereqs.includes(focus) ? "ring-2 ring-sky-400" : "opacity-40";

  const pct = Math.round((doneCredits / Math.max(1, totalCredits)) * 100);

  return (
    <div className="space-y-5">
      <div className="card">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-sm text-muted">{t("الساعات المجتازة", "Credit hours passed")}</div>
            <div className="text-2xl font-bold">{doneCredits} <span className="text-base font-normal text-muted">{t("من", "of")} {totalCredits}</span></div>
          </div>
          <div className="min-w-[200px] flex-1"><Progress value={pct} /></div>
        </div>
        <p className="mt-3 text-xs text-muted"> {summerRule}</p>
        <div className="mt-3 flex flex-wrap gap-3 text-xs">
          {Object.entries(STATE).map(([k, v]) => (
            <span key={k} className="flex items-center gap-1.5">
              <span className={`inline-block h-2.5 w-2.5 rounded-full ${v.chip}`} />
              {t(v.ar, v.en)}
            </span>
          ))}
        </div>
        {focus && (
          <p className="mt-3 rounded-xl bg-paper p-2 text-xs">
            <b>{focus}</b> — <span className="text-amber-700">{t("البرتقالي: متطلبها السابق", "amber: its prerequisite")}</span> ·
            <span className="text-sky-700">{t("الأزرق: ما تفتحه", "blue: what it unlocks")}</span>
            <button onClick={() => setFocus(null)} className="ms-2 text-brand underline">{t("إلغاء", "clear")}</button>
          </p>
        )}
      </div>

      {levels.map((lv) => (
        <section key={lv.level}>
          <h2 className="mb-2 text-sm font-bold text-muted">{t(lv.label[0], lv.label[1])}</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {lv.courses.map((c) => {
              const s = STATE[c.state];
              const opens = unlockedBy(c.code);
              return (
                <button
                  key={c.code}
                  onClick={() => setFocus(focus === c.code ? null : c.code)}
                  className={`rounded-xl border p-3 text-start transition ${s.ring} ${related(c)}`}
                  aria-pressed={focus === c.code}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-bold">
                        {c.code}
                        {c.coop && <Icon name="briefcase" size={13} className="ms-1 inline text-brand" />}
                      </div>
                      <div className="text-sm">{c.name}</div>
                      <div className="text-[11px] text-muted" dir="ltr">{c.name_other}</div>
                    </div>
                    <Badge tone={c.state === "passed" ? "green" : c.state === "failed" ? "red" : c.state === "open" ? "brand" : "gray"}>
                      {t(s.ar, s.en)}
                    </Badge>
                  </div>

                  <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-muted">
                    <span>{c.credits} {t("ساعات", "cr")}</span>
                    {c.summer ? <span> {t("تُتاح صيفًا", "summer OK")}</span> : <span> {t("لا تُتاح صيفًا", "not in summer")}</span>}
                  </div>

                  {c.prereqs.length > 0 && (
                    <div className="mt-2 text-xs">
                      <span className="text-muted">{t("المتطلب السابق:", "Prerequisite:")} </span>
                      {c.prereqs.map((p) => (
                        <span key={p} className={`me-1 rounded px-1.5 py-0.5 ${c.missing.includes(p) ? "bg-red-50 text-red-700" : "bg-green-50 text-green-700"}`}>
                          {p}
                        </span>
                      ))}
                    </div>
                  )}

                  {opens.length > 0 && (
                    <div className="mt-1 text-[11px] text-muted">
                      {t("يفتح لك:", "Unlocks:")} {opens.join("، ")}
                    </div>
                  )}

                  {c.review && (
                    <div className="mt-2 rounded-lg bg-amber-50 p-1.5 text-[11px] text-amber-800"> {c.review}</div>
                  )}
                </button>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
