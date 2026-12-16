"use client";
import { useState } from "react";
import { useLang, useT } from "@/components/providers";

export function SosPanel({ buildings, active }: { buildings: any[]; active: boolean }) {
  const t = useT();
  const lang = useLang();
  const [b, setB] = useState("A2");
  const [state, setState] = useState<"idle" | "confirm" | "sent">("idle");
  const [escort, setEscort] = useState(active);
  const [note, setNote] = useState("");
  const post = (body: any) => fetch("/api/safety", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const sos = async () => {
    let coords: any = {};
    try {
      coords = await new Promise((res) => navigator.geolocation?.getCurrentPosition((p) => res({ lat: p.coords.latitude, lng: p.coords.longitude }), () => res({}), { timeout: 3000 }) ?? res({}));
    } catch {}
    await post({ action: "sos", building: b, note, ...coords });
    setState("sent");
    if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
  };
  return (
    <section className="card text-center">
      <label className="label text-start">{t("أين أنت الآن؟", "Where are you?")}</label>
      <select className="input" value={b} onChange={(e) => setB(e.target.value)}>{buildings.map((x) => <option key={x.code} value={x.code}>{x.code} – {lang === "ar" ? x.name_ar : x.name_en}</option>)}</select>
      <input className="input mt-2" value={note} onChange={(e) => setNote(e.target.value)} placeholder={t("وصف قصير (اختياري): الدور، نوع الحالة…", "Short note (optional)")} />
      <div className="my-8 grid place-items-center">
        {state === "sent" ? (
          <div className="grid h-52 w-52 place-items-center rounded-full bg-green-600 text-on-fill text-xl font-bold p-6" role="status">{t("وصل البلاغ — الأمن في الطريق", "Alert sent — help is coming")}</div>
        ) : state === "confirm" ? (
          <div className="space-y-3">
            <p className="font-bold">{t("تأكيد إرسال بلاغ طوارئ؟", "Send an emergency alert?")}</p>
            <div className="flex gap-2 justify-center"><button onClick={sos} className="btn-primary !bg-red-600 !px-8 !py-3 text-lg">{t("نعم، أرسل", "Yes, send")}</button><button onClick={() => setState("idle")} className="btn-ghost">{t("إلغاء", "Cancel")}</button></div>
          </div>
        ) : (
          <button onClick={() => setState("confirm")} className="h-52 w-52 rounded-full bg-red-600 text-on-fill text-4xl font-bold shadow-[0_0_0_12px_rgba(220,38,38,0.2)] hover:scale-105 transition" aria-label={t("زر الطوارئ", "SOS button")}>SOS</button>
        )}
      </div>
      <div className="rounded-xl bg-paper p-4 text-start">
        <h3 className="font-bold">{t("رافقني (Walk with me)", "Walk with me")}</h3>
        <p className="text-sm text-muted">{t("عند التنقل ليلًا داخل الحرم، شارك رحلتك مؤقتًا مع مركز الأمن حتى تصل.", "Share your walk with campus security until you arrive.")}</p>
        {escort ? (
          <button onClick={async () => { await post({ action: "escort-end" }); setEscort(false); }} className="btn-dark mt-2">{t("وصلت بأمان", "I arrived safely")}</button>
        ) : (
          <button onClick={async () => { await post({ action: "escort-start", building: b, note }); setEscort(true); }} className="btn-primary mt-2">{t("ابدأ المرافقة", "Start escort")}</button>
        )}
      </div>
    </section>
  );
}
