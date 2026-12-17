"use client";
import { When } from "@/components/when";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useT } from "@/components/providers";
import { Icon } from "@/components/icons";
import { Badge, Progress } from "@/components/ui";

export function AdviseeRow({ s, risk }: { s: any; risk: any }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const [msg, setMsg] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const send = async () => {
    setBusy(true);
    setFailed(false);
    try {
      const r = await fetch("/api/advisor/message", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ student_id: s.id, body: msg }) });
      if (r.ok) setSent(true);
      else setFailed(true);
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      <tr>
        <td><div className="font-semibold">{s.name}</div><div className="text-xs text-muted">{s.no} · {s.major} · L{s.level}</div></td>
        <td>{s.gpa}{s.prev && s.prev - s.gpa >= 0.3 && <span className="inline-flex items-center text-red-600 text-xs"><Icon name="down" size={12} />{(s.prev - s.gpa).toFixed(2)}</span>}</td>
        <td>{Math.round(s.att * 100)}%</td>
        <td className="min-w-28"><Badge tone={risk.tone}>{risk.score}</Badge><div className="mt-1"><Progress value={risk.score} tone={risk.level === "high" ? "red" : risk.level === "medium" ? "amber" : "green"} /></div></td>
        <td><button onClick={() => setOpen(!open)} className="btn-ghost !py-0.5 text-xs">{open ? "" : t("تفاصيل", "Details")}</button></td>
      </tr>
      {open && (
        <tr>
          <td colSpan={5} className="bg-paper">
            <ul className="text-sm list-disc ps-5">{risk.factors.map((f: string, i: number) => <li key={i}>{f}</li>)}</ul>
            <div className="mt-2 flex gap-2">
              <input className="input" placeholder={t("رسالة للطالب (مثال: أود مقابلتك هذا الأسبوع)", "Message (e.g. let's meet this week)")} value={msg} onChange={(e) => setMsg(e.target.value)} />
              <button disabled={!msg || sent || busy} onClick={send} className="btn-primary">{sent ? t("أُرسلت", "Sent") : busy ? "…" : t("إرسال", "Send")}</button>
            </div>
            {failed && <div role="alert" className="mt-2 text-sm text-red-600">{t("لم تُرسل الرسالة، حاول مرة أخرى.", "The message wasn't sent. Please try again.")}</div>}
          </td>
        </tr>
      )}
    </>
  );
}

export function AdvisorAppt({ a }: { a: any }) {
  const t = useT();
  const router = useRouter();
  const set = async (status: string) => {
    await fetch("/api/appointments", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: a.id, status }) });
    router.refresh();
  };
  return (
    <li className="rounded-lg border border-line p-2 text-sm">
      <div className="flex justify-between"><b>{a.display}</b><Badge tone={a.status === "confirmed" ? "green" : "amber"}>{a.status}</Badge></div>
      <div className="text-xs text-muted"><When iso={a.starts_at} /></div>
      {a.status === "requested" && <button onClick={() => set("confirmed")} className="btn-ghost !py-0.5 text-xs mt-1">{t("تأكيد", "Confirm")}</button>}
    </li>
  );
}
