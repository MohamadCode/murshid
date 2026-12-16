"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useLang, useT } from "./providers";

export type ViewOption = { user_id: number; name_ar: string; name_en: string; student_no: string; level: number; major_code: string };

/**
 * Staff bar: the student-facing screens below always belong to somebody, so
 * say whose record this is and let the viewer change it.
 */
export function ViewAsBar({ options, current }: { options: ViewOption[]; current: number | null }) {
  const t = useT();
  const lang = useLang();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState("");

  const now = options.find((o) => o.user_id === current);
  const shown = filter.trim()
    ? options.filter((o) => (o.name_ar + o.name_en + o.student_no).toLowerCase().includes(filter.trim().toLowerCase()))
    : options;

  const pick = async (id: number) => {
    setBusy(true);
    await fetch("/api/admin/view", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ student_id: id }),
    });
    setBusy(false);
    setOpen(false);
    router.refresh();
  };

  return (
    <div className="no-print border-b border-info/25 bg-info-soft px-4 py-1.5 text-info md:px-8">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-2 text-2xs">
        <span className="font-bold">{t("تعرض سجل الطالب", "Viewing the record of")}</span>
        <button
          onClick={() => setOpen((v) => !v)}
          disabled={busy}
          className="rounded-lg border border-info/30 bg-surface/70 px-2 py-0.5 font-bold transition-colors hover:bg-surface"
          aria-expanded={open}
        >
          {now ? `${lang === "ar" ? now.name_ar : now.name_en} · ${now.student_no}` : t("لا يوجد طلاب", "no students")} 
        </button>
        <span className="opacity-75">
          {t("كل ما تحته يخص هذا الطالب، ويمكنك التعديل عليه.", "Everything below belongs to this student and can be edited.")}
        </span>
      </div>

      {open && (
        <div className="mx-auto mt-2 max-w-7xl rounded-xl border border-line bg-surface p-2 shadow-e3">
          <input
            autoFocus className="input mb-2 !py-1.5 text-xs" value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder={t("ابحث بالاسم أو الرقم الجامعي…", "Search by name or student number…")}
            aria-label={t("بحث", "Search")}
          />
          <ul className="max-h-72 overflow-y-auto">
            {shown.slice(0, 120).map((o) => (
              <li key={o.user_id}>
                <button
                  onClick={() => pick(o.user_id)}
                  className={`flex w-full items-center justify-between gap-3 rounded-lg px-2 py-1.5 text-start text-xs transition-colors hover:bg-sunken ${
                    o.user_id === current ? "bg-brand-soft font-bold text-brand-dark" : "text-ink"
                  }`}
                >
                  <span className="truncate">{lang === "ar" ? o.name_ar : o.name_en}</span>
                  <span className="shrink-0 text-muted" dir="ltr">{o.student_no} · {o.major_code} · L{o.level}</span>
                </button>
              </li>
            ))}
            {shown.length === 0 && <li className="p-2 text-xs text-muted">{t("لا نتائج.", "No matches.")}</li>}
          </ul>
        </div>
      )}
    </div>
  );
}
