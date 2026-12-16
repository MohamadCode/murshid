"use client";
import { useEffect, useMemo, useState } from "react";
import { useLang, useT } from "@/components/providers";
import { shortestPath, NODES, EDGES } from "@/lib/campus";
import { Badge, Progress } from "@/components/ui";

const CAT_COLOR: Record<string, string> = {
  academic: "#dbeafe", admin: "#ede9fe", library: "#fde68a", services: "#fed7aa", health: "#fecaca", mosque: "#d1fae5",
  sports: "#bbf7d0", housing: "#e9d5ff", parking: "#e5e7eb", gate: "#d6d3d1",
};

const TOUR = ["A2", "A2", "A2", "A1", "A2", "A2", "A2"];

export function CampusMap({ buildings, rooms, initialB, initialR, tour, alerts }: { buildings: any[]; rooms: any[]; initialB?: string; initialR?: string; tour: boolean; alerts: string[] }) {
  const t = useT();
  const lang = useLang();
  const [sel, setSel] = useState<string | undefined>(initialB);
  const [room, setRoom] = useState<string | undefined>(initialR);
  const [from, setFrom] = useState("A2");
  const [accessible, setAccessible] = useState(false);
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<any[]>([]);
  const [showOcc, setShowOcc] = useState(true);
  const [tourStep, setTourStep] = useState(tour ? 0 : -1);
  const nm = (x: any) => (lang === "ar" ? x.name_ar : x.name_en);
  const b = buildings.find((x) => x.code === sel);
  const route = useMemo(() => (sel && from && sel !== from ? shortestPath(from, sel, accessible) : null), [sel, from, accessible]);

  useEffect(() => {
    if (tourStep >= 0) setSel(TOUR[tourStep]);
  }, [tourStep]);

  const search = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!query.trim()) return;
    const r = await fetch(`/api/map?q=${encodeURIComponent(query)}`);
    const j = await r.json();
    setHits(j);
    if (j[0]) choose(j[0]);
  };
  const choose = (h: any) => {
    setSel(h.building_code || h.code);
    setRoom(h.room_no);
  };
  const bRooms = rooms.filter((r) => r.building_code === sel);
  const studyRooms = rooms.filter((r) => r.kind === "study");
  const occ = (code: string) => {
    const rs = studyRooms.filter((r) => r.building_code === code);
    if (!rs.length) return null;
    const used = rs.reduce((a, r) => a + r.occupancy, 0);
    const cap = rs.reduce((a, r) => a + r.capacity, 0);
    return used / cap;
  };

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <div className="lg:col-span-2 space-y-3">
        <form onSubmit={search} className="flex gap-2">
          <input className="input" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t("مثال: قاعة 201، مكتب القبول والتسجيل، عيادة الأسنان…", "e.g. classroom 201, admissions, dental clinic…")} aria-label={t("بحث في الخريطة", "Search map")} />
          <button className="btn-primary">{t("بحث", "Search")}</button>
        </form>
        {hits.length > 1 && (
          <div className="flex flex-wrap gap-1">
            {hits.slice(0, 6).map((h, i) => (
              <button key={i} onClick={() => choose(h)} className="chip bg-gray-100 hover:bg-brand-soft">{h.type === "room" ? `${h.building_code}-${h.room_no} ${nm(h)}` : `${h.code} ${nm(h)}`}</button>
            ))}
          </div>
        )}
        <div className="card !p-2">
          <svg viewBox="0 0 1000 700" className="w-full h-auto rounded-xl bg-[#f3f1ea]" role="img" aria-label={t("خريطة الحرم الجامعي", "Campus map")}>
            {EDGES.map(([a, c, acc], i) => (
              <line key={i} x1={NODES[a][0]} y1={NODES[a][1]} x2={NODES[c][0]} y2={NODES[c][1]} stroke={acc ? "#d6d0c4" : "#cfc6b6"} strokeWidth={acc ? 14 : 10} strokeDasharray={acc ? undefined : "6 6"} strokeLinecap="round" />
            ))}
            {buildings.map((x) => {
              const o = showOcc ? occ(x.code) : null;
              const active = x.code === sel;
              return (
                <g key={x.code} onClick={() => { setSel(x.code); setRoom(undefined); }} className="cursor-pointer" role="button" aria-label={nm(x)} tabIndex={0} onKeyDown={(e) => e.key === "Enter" && setSel(x.code)}>
                  <rect x={x.x} y={x.y} width={x.w} height={x.h} rx={10} fill={CAT_COLOR[x.category] || "#eee"} stroke={active ? "#f26b0f" : "#9ca3af"} strokeWidth={active ? 4 : 1} />
                  <text x={x.x + x.w / 2} y={x.y + x.h / 2 - 4} textAnchor="middle" fontSize={15} fontWeight={700} fill="#16161a">{x.code}</text>
                  <text x={x.x + x.w / 2} y={x.y + x.h / 2 + 14} textAnchor="middle" fontSize={x.w < 110 ? 9 : 11} fill="#374151">{nm(x).slice(0, x.w < 110 ? 14 : 24)}</text>
                  {o !== null && <circle cx={x.x + x.w - 12} cy={x.y + 12} r={8} fill={o > 0.85 ? "#dc2626" : o > 0.5 ? "#f59e0b" : "#16a34a"}><title>{`${Math.round(o * 100)}%`}</title></circle>}
                  {alerts.includes(x.code) && <text x={x.x + 6} y={x.y + 18} fontSize={16}></text>}
                  {!x.has_ramp && <text x={x.x + 6} y={x.y + x.h - 6} fontSize={11}></text>}
                </g>
              );
            })}
            {route && (
              <>
                <polyline points={route.points.map((p) => p.join(",")).join(" ")} fill="none" stroke="#f26b0f" strokeWidth={6} strokeLinejoin="round" strokeLinecap="round" strokeDasharray="12 8">
                  <animate attributeName="stroke-dashoffset" from="40" to="0" dur="1s" repeatCount="indefinite" />
                </polyline>
                <circle cx={route.points[0][0]} cy={route.points[0][1]} r={9} fill="#16161a" />
                <circle cx={route.points.at(-1)![0]} cy={route.points.at(-1)![1]} r={10} fill="#f26b0f" stroke="white" strokeWidth={3} />
              </>
            )}
          </svg>
          <div className="flex flex-wrap items-center gap-3 px-2 py-2 text-xs">
            <label className="flex items-center gap-1">{t("أنا عند:", "I'm at:")}
              <select className="input !py-1 !w-auto" value={from} onChange={(e) => setFrom(e.target.value)}>{buildings.map((x) => <option key={x.code} value={x.code}>{x.code} – {nm(x)}</option>)}</select>
            </label>
            <label className="flex items-center gap-1"><input type="checkbox" checked={accessible} onChange={(e) => setAccessible(e.target.checked)} />  {t("مسار ميسّر (بدون درج)", "Step-free route")}</label>
            <label className="flex items-center gap-1"><input type="checkbox" checked={showOcc} onChange={(e) => setShowOcc(e.target.checked)} /> {t("إشغال قاعات المذاكرة", "Study-space occupancy")}</label>
            <span className="text-muted">- - - {t("درج", "stairs")}</span>
          </div>
        </div>
      </div>
      <div className="space-y-3">
        {tourStep >= 0 && (
          <section className="card !bg-brand-soft">
            <h2 className="font-bold">{t("جولة الطالب المستجد", "New student tour")} ({tourStep + 1}/{TOUR.length})</h2>
            <p className="text-sm mt-1">{b && nm(b)}</p>
            <div className="mt-2 flex gap-2">
              <button disabled={tourStep === 0} onClick={() => setTourStep(tourStep - 1)} className="btn-ghost !py-1">{t("السابق", "Back")}</button>
              {tourStep < TOUR.length - 1 ? <button onClick={() => { setFrom(TOUR[tourStep]); setTourStep(tourStep + 1); }} className="btn-primary !py-1">{t("التالي", "Next")}</button> : <button onClick={() => setTourStep(-1)} className="btn-dark !py-1">{t("إنهاء", "Finish")}</button>}
            </div>
          </section>
        )}
        {!b ? (
          <section className="card text-sm text-muted">{t("اضغط على مبنى أو ابحث لعرض التفاصيل.", "Click a building or search to see details.")}</section>
        ) : (
          <section className="card">
            <div className="flex items-start justify-between gap-2">
              <div><div className="text-xs font-bold text-brand">{b.code}</div><h2 className="text-lg font-bold">{nm(b)}</h2></div>
              <Badge>{b.hours}</Badge>
            </div>
            {room && (() => {
              const r = bRooms.find((x) => x.room_no === room);
              return r ? <div className="mt-2 rounded-lg bg-brand-soft p-2 text-sm"> <b>{nm(r)}</b> — {t("رقم", "No.")} {r.room_no} · {t("الدور", "Floor")} {r.floor}</div> : null;
            })()}
            {route && <div className="mt-2 rounded-lg bg-paper p-2 text-sm"> {route.meters} {t("متر", "m")} · ~{route.minutes} {t("دقيقة مشيًا", "min walk")} {accessible && "· "}</div>}
            {sel !== from && !route && <div className="mt-2 text-sm text-red-600">{t("لا يوجد مسار ميسّر متاح لهذا المبنى.", "No step-free route available.")}</div>}
            <div className="mt-2 flex flex-wrap gap-1 text-xs">
              <Badge tone={b.has_elevator ? "green" : "gray"}>{b.has_elevator ? t("مصعد", "Elevator") : t("بدون مصعد", "No elevator")}</Badge>
              <Badge tone={b.has_ramp ? "green" : "red"}>{b.has_ramp ? t("منحدر", "Ramp") : t("بدون منحدر", "No ramp")}</Badge>
              <Badge>{b.floors} {t("أدوار", "floors")}</Badge>
              {b.facilities.map((f: string) => <Badge key={f} tone="blue">{f}</Badge>)}
            </div>
            <h3 className="mt-3 text-sm font-bold">{t("المكاتب والقاعات", "Offices & rooms")}</h3>
            <ul className="mt-1 max-h-72 overflow-y-auto divide-y divide-line text-sm">
              {bRooms.map((r) => (
                <li key={r.id} className={`py-1.5 ${r.room_no === room ? "bg-brand-soft" : ""}`}>
                  <button onClick={() => setRoom(r.room_no)} className="w-full text-start">
                    <div className="flex justify-between gap-2"><span>{r.kind === "office" ? "" : r.kind === "study" ? "" : r.kind === "lab" ? "" : ""} {nm(r)}</span><span className="text-xs text-muted">{r.room_no} · F{r.floor}</span></div>
                    {r.kind === "study" && <div className="mt-1 flex items-center gap-2 text-xs"><Progress value={(r.occupancy / r.capacity) * 100} tone={r.occupancy / r.capacity > 0.85 ? "red" : r.occupancy / r.capacity > 0.5 ? "amber" : "green"} /><span className="whitespace-nowrap">{r.occupancy}/{r.capacity}</span></div>}
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}
        <section className="card">
          <h2 className="font-bold text-sm mb-2">{t("أماكن مذاكرة متاحة الآن", "Study spaces available now")}</h2>
          <ul className="space-y-1 text-sm">
            {[...studyRooms].sort((a, b2) => a.occupancy / a.capacity - b2.occupancy / b2.capacity).map((r) => (
              <li key={r.id}><button className="w-full text-start" onClick={() => { setSel(r.building_code); setRoom(r.room_no); }}>
                <div className="flex justify-between"><span>{nm(r)}</span><span className="text-xs">{r.capacity - r.occupancy} {t("مقعد فارغ", "free")}</span></div>
              </button></li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
