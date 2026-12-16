"use client";
import { useEffect, useState } from "react";
import { useLang, useT } from "@/components/providers";
import { Badge, Progress, Stat } from "@/components/ui";

export function SecurityConsole({ buildings }: { buildings: any[] }) {
  const t = useT();
  const lang = useLang();
  const [d, setD] = useState<any>(null);
  const [cast, setCast] = useState({ title: "", body: "" });
  const load = async () => { const r = await fetch("/api/security"); if (r.ok) setD(await r.json()); };
  useEffect(() => { load(); const id = setInterval(load, 4000); return () => clearInterval(id); }, []);
  const call = async (method: string, body: any) => { await fetch("/api/security", { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }); load(); };
  if (!d) return <p className="text-muted">…</p>;
  const open = d.incidents.filter((i: any) => i.status !== "resolved");
  const kindLabel = (k: string) => ({ panic: t("طوارئ", "Panic"), fall: t("سقوط", "Fall"), escort: t("مرافقة", "Escort") } as any)[k] || k;
  return (
    <div className="space-y-4">
      <div className="grid gap-3 grid-cols-2 lg:grid-cols-4">
        <Stat label={t("بلاغات مفتوحة", "Open incidents")} value={d.stats.open} tone={d.stats.open ? "bad" : "good"} />
        <Stat label={t("بلاغات اليوم", "Today")} value={d.stats.today} />
        <Stat label={t("متوسط زمن الإغلاق", "Avg resolution")} value={d.stats.avg_min != null ? `${d.stats.avg_min} ${t("د", "min")}` : "—"} />
        <Stat label={t("أجهزة متصلة", "Devices online")} value={d.devices.length} />
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <section className="card lg:col-span-2 !p-2">
          <svg viewBox="0 0 1000 700" className="w-full rounded-xl bg-[#1c1c21]" role="img" aria-label={t("خريطة البلاغات", "Incident map")}>
            {buildings.map((b) => (
              <g key={b.code}>
                <rect x={b.x} y={b.y} width={b.w} height={b.h} rx={8} fill={open.some((i: any) => i.building_code === b.code) ? "#7f1d1d" : "#2a2a31"} stroke="#444" />
                <text x={b.x + b.w / 2} y={b.y + b.h / 2 + 5} textAnchor="middle" fill="#aaa" fontSize={14}>{b.code}</text>
              </g>
            ))}
            {open.filter((i: any) => i.x != null).map((i: any) => (
              <g key={i.id}>
                <circle cx={i.x} cy={i.y} r={14} fill={i.kind === "escort" ? "#3b82f6" : "#ef4444"}>
                  <animate attributeName="r" values="12;26;12" dur="1.4s" repeatCount="indefinite" />
                  <animate attributeName="opacity" values="1;0.4;1" dur="1.4s" repeatCount="indefinite" />
                </circle>
                <circle cx={i.x} cy={i.y} r={7} fill="white" />
              </g>
            ))}
          </svg>
        </section>
        <section className="card">
          <h2 className="font-bold mb-2">{t("البلاغات", "Incidents")}</h2>
          <ul className="space-y-2 max-h-[420px] overflow-y-auto">
            {d.incidents.map((i: any) => (
              <li key={i.id} className={`rounded-lg border p-2 text-sm ${i.status === "open" ? "border-red-400 bg-red-50" : "border-line"}`}>
                <div className="flex justify-between"><b>{kindLabel(i.kind)} · {i.building_code}</b><Badge tone={i.status === "resolved" ? "green" : i.status === "ack" ? "blue" : "red"}>{i.status}</Badge></div>
                <div className="text-xs text-muted">{i.source} · {i.device_id || (lang === "ar" ? i.name_ar : i.name_en) || "—"} · {new Date(i.created_at).toLocaleTimeString()}</div>
                {i.note && <div className="text-xs">{i.note}</div>}
                {i.status !== "resolved" && (
                  <div className="mt-1 flex gap-1">
                    {i.status === "open" && <button onClick={() => call("PATCH", { id: i.id, status: "ack" })} className="btn-ghost !py-0.5 text-xs">{t("استلام وتوجيه دورية", "Acknowledge")}</button>}
                    <button onClick={() => call("PATCH", { id: i.id, status: "resolved" })} className="btn-ghost !py-0.5 text-xs">{t("إغلاق", "Resolve")}</button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        </section>
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <section className="card">
          <h2 className="font-bold mb-2">{t("محاكي إنترنت الأشياء", "IoT simulator")}</h2>
          <div className="flex flex-col gap-2">
            <button onClick={() => call("POST", { action: "simulate", kind: "panic", device_id: "PANIC-A2" })} className="btn-ghost">{t("ضغط زر طوارئ في السكن A2", "Press panic button at A2")}</button>
            <button onClick={() => call("POST", { action: "simulate", kind: "fall" })} className="btn-ghost">{t("كشف سقوط من سوار ذكي (A2)", "Wristband fall detection (A2)")}</button>
            <button onClick={() => call("POST", { action: "simulate", kind: "occupancy" })} className="btn-ghost">{t("تحديث مستشعرات الإشغال", "Refresh occupancy sensors")}</button>
          </div>
          <p className="mt-2 text-[11px] text-muted">{t("الأجهزة الحقيقية (ESP32) ترسل إلى ‎/api/iot/ingest‎ بنفس الصيغة — انظر scripts/iot-sim.ts و docs/esp32.", "Real devices (ESP32) post to /api/iot/ingest — see scripts/iot-sim.ts.")}</p>
        </section>
        <section className="card">
          <h2 className="font-bold mb-2">{t("إشغال أماكن الدراسة", "Study-space occupancy")}</h2>
          <ul className="space-y-2 text-sm">{d.rooms.map((r: any) => (
            <li key={r.id}><div className="flex justify-between"><span>{r.code}-{r.room_no} {lang === "ar" ? r.name_ar : r.name_en}</span><span>{r.occupancy}/{r.capacity}</span></div><Progress value={(r.occupancy / r.capacity) * 100} tone={r.occupancy / r.capacity > 0.85 ? "red" : r.occupancy / r.capacity > 0.5 ? "amber" : "green"} /></li>
          ))}</ul>
        </section>
        <section className="card space-y-2">
          <h2 className="font-bold">{t("تنبيه عام لكل الطلاب", "Broadcast to all students")}</h2>
          <input className="input" placeholder={t("العنوان (مثال: تنبيه غبار)", "Title")} value={cast.title} onChange={(e) => setCast({ ...cast, title: e.target.value })} />
          <textarea className="input" rows={3} placeholder={t("النص", "Message")} value={cast.body} onChange={(e) => setCast({ ...cast, body: e.target.value })} />
          <button disabled={!cast.title} onClick={async () => { await call("POST", { action: "broadcast", ...cast }); setCast({ title: "", body: "" }); }} className="btn-primary w-full !bg-red-600">{t("إرسال للجميع", "Send to everyone")}</button>
        </section>
      </div>
    </div>
  );
}
