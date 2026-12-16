"use client";
import { useT } from "./providers";

const DAYS = ["SUN", "MON", "TUE", "WED", "THU"];
// ألوان تمرّ جميعها باختبار التباين 4.5:1 مع نص أبيض.
const COLORS = ["#b34a08", "#2563eb", "#047857", "#7c3aed", "#b81f63", "#0e7490", "#8f5706"];
const fmt = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;

export function ScheduleGrid({ sections: raw, compact = false }: { sections: any[]; compact?: boolean }) {
  const t = useT();
  // Tolerate partial rows: this grid is also fed by the AI tool loop.
  const sections = (Array.isArray(raw) ? raw : []).filter((s) => s && s.days != null && Number.isFinite(Number(s.start_min)) && Number.isFinite(Number(s.end_min)));
  const start = 8 * 60;
  const end = 17 * 60;
  const h = compact ? 0.45 : 0.8; // px per minute
  const codes = [...new Set(sections.map((s) => s.course_code))];
  const dayName: Record<string, string> = { SUN: t("الأحد", "Sun"), MON: t("الاثنين", "Mon"), TUE: t("الثلاثاء", "Tue"), WED: t("الأربعاء", "Wed"), THU: t("الخميس", "Thu") };
  return (
    <div className="overflow-x-auto">
      <div className="grid min-w-[520px]" style={{ gridTemplateColumns: `48px repeat(5, 1fr)` }}>
        <div />
        {DAYS.map((d) => <div key={d} className="text-center text-xs font-bold py-1">{dayName[d]}</div>)}
        <div className="relative" style={{ height: (end - start) * h }}>
          {Array.from({ length: 10 }, (_, i) => (
            <div key={i} className="absolute text-[10px] text-muted" style={{ top: i * 60 * h - 6 }}>{fmt(start + i * 60)}</div>
          ))}
        </div>
        {DAYS.map((d) => (
          <div key={d} className="relative border-s border-line bg-surface" style={{ height: (end - start) * h }}>
            {Array.from({ length: 9 }, (_, i) => <div key={i} className="absolute inset-x-0 border-t border-dashed border-line/70" style={{ top: i * 60 * h }} />)}
            {sections.filter((s) => (Array.isArray(s.days) ? s.days : String(s.days).split(/[,\s/]+/)).includes(d)).map((s) => {
              const color = COLORS[codes.indexOf(s.course_code) % COLORS.length];
              return (
                <div key={s.id + d} className="absolute inset-x-0.5 overflow-hidden rounded-md p-1 text-[10px] leading-tight text-white" style={{ top: (s.start_min - start) * h, height: (s.end_min - s.start_min) * h, background: color }} title={`${s.course_code} ${fmt(s.start_min)}-${fmt(s.end_min)}`}>
                  <b>{s.course_code}</b>{!compact && <> · {s.section_no}<br />{fmt(s.start_min)}–{fmt(s.end_min)}<br />{s.building_code}-{s.room_no}</>}
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
