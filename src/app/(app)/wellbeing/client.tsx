"use client";
import { useEffect, useState } from "react";
import { useT } from "@/components/providers";
import { StreamChat } from "@/components/stream-chat";

export function Breathing() {
  const t = useT();
  const [on, setOn] = useState(false);
  const [phase, setPhase] = useState(0);
  const phases = [[t("شهيق", "Inhale"), 4], [t("احبس", "Hold"), 4], [t("زفير", "Exhale"), 6]] as const;
  useEffect(() => {
    if (!on) return;
    const id = setTimeout(() => setPhase((p) => (p + 1) % 3), (phases[phase][1] as number) * 1000);
    return () => clearTimeout(id);
  }, [on, phase]); // eslint-disable-line
  const scale = phase === 0 ? 1.25 : phase === 1 ? 1.25 : 0.8;
  return (
    <section className="card text-center">
      <h2 className="font-bold">{t("تمرين التنفس ٤-٤-٦", "4-4-6 breathing")}</h2>
      <div className="my-4 grid place-items-center h-32">
        <div className="grid h-24 w-24 place-items-center rounded-full bg-green-200 text-sm font-bold text-green-900" style={{ transform: `scale(${on ? scale : 1})`, transition: `transform ${phases[phase][1]}s ease-in-out` }}>
          {on ? phases[phase][0] : ""}
        </div>
      </div>
      <button onClick={() => { setOn(!on); setPhase(0); }} className="btn-ghost">{on ? t("إيقاف", "Stop") : t("ابدأ", "Start")}</button>
    </section>
  );
}

export function SupportForm() {
  const t = useT();
  const [f, setF] = useState({ message: "", anonymous: false, appointment: true, kind: "counseling" });
  const [done, setDone] = useState(false);
  const send = async () => {
    await fetch("/api/wellbeing/support", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(f) });
    setDone(true);
  };
  if (done) return <section className="card !bg-green-50"><b> {t("وصل طلبك", "Request received")}</b><p className="text-sm mt-1">{t("سيتواصل معك فريق الإرشاد قريبًا. إن كنت في خطر اتصل بـ 911.", "The team will reach out soon. If you are in danger call 911.")}</p></section>;
  return (
    <section className="card">
      <h2 className="font-bold mb-2">{t("اطلب دعمًا من مختص", "Ask a specialist")}</h2>
      <select className="input mb-2" value={f.kind} onChange={(e) => setF({ ...f, kind: e.target.value })}>
        <option value="counseling">{t("مركز الإرشاد النفسي", "Counseling center")}</option>
        <option value="health">{t("المركز الصحي", "Health center")}</option>
      </select>
      <textarea className="input mb-2" rows={3} placeholder={t("اكتب ما تشعر به (اختياري)", "Tell us how you feel (optional)")} value={f.message} onChange={(e) => setF({ ...f, message: e.target.value })} />
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.anonymous} onChange={(e) => setF({ ...f, anonymous: e.target.checked, appointment: e.target.checked ? false : f.appointment })} /> {t("إرسال مجهول الهوية", "Send anonymously")}</label>
      {!f.anonymous && <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.appointment} onChange={(e) => setF({ ...f, appointment: e.target.checked })} /> {t("احجز لي موعدًا", "Book me an appointment")}</label>}
      <button onClick={send} className="btn-primary w-full mt-2">{t("إرسال", "Send")}</button>
    </section>
  );
}

export function CompanionChat() {
  const t = useT();
  return (
    <StreamChat
      endpoint="/api/wellbeing/chat"
      height="h-[320px]"
      intro={t("مرحبًا أنا رفيق العافية. كيف تشعر اليوم؟", "Hi I'm your wellbeing companion. How are you feeling today?")}
      suggestions={[t("عندي قلق من الاختبارات", "I'm anxious about exams"), t("ما أقدر أنام زين", "I can't sleep well"), t("أحس بالوحدة في الجامعة", "I feel lonely at university")]}
    />
  );
}
