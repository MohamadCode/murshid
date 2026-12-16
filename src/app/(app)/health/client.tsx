"use client";
import { When } from "@/components/when";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useT, useLang } from "@/components/providers";
import { Badge } from "@/components/ui";

async function patch(body: unknown) {
  await fetch("/api/health", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
}

export function AlertRow({ a }: { a: any }) {
  const t = useT();
  const router = useRouter();
  const [notes, setNotes] = useState(a.notes || "");
  const set = async (status: string) => { await patch({ type: "alert", id: a.id, status, notes }); router.refresh(); };
  const tone = a.level >= 3 ? "red" : a.level === 2 ? "amber" : "blue";
  return (
    <tr className={a.status === "closed" ? "opacity-50" : ""}>
      <td><Badge tone={tone}>{a.level >= 3 ? t("عاجل", "Urgent") : a.level === 2 ? t("متوسط", "Medium") : t("منخفض", "Low")}</Badge><div className="text-[10px] text-muted mt-1">{a.source}</div></td>
      <td className="min-w-40"><div className="font-semibold">{a.display}</div>{!a.anonymous && <div className="text-xs text-muted">{a.major_code} · GPA {a.gpa}</div>}<div className="text-[10px] text-muted"><When iso={a.created_at} /></div></td>
      <td className="min-w-48 text-sm">{a.reason}<input className="input mt-1 !py-1 text-xs" placeholder={t("ملاحظات سرية", "Confidential notes")} value={notes} onChange={(e) => setNotes(e.target.value)} /></td>
      <td className="whitespace-nowrap">
        <div className="mb-1"><Badge>{a.status}</Badge></div>
        <div className="flex flex-col gap-1">
          <button onClick={() => set("contacted")} className="btn-ghost !py-0.5 text-xs">{t("تم التواصل", "Contacted")}</button>
          <button onClick={() => set("scheduled")} className="btn-ghost !py-0.5 text-xs">{t("جُدول موعد", "Scheduled")}</button>
          <button onClick={() => set("closed")} className="btn-ghost !py-0.5 text-xs">{t("إغلاق", "Close")}</button>
        </div>
      </td>
    </tr>
  );
}

export function ApptRow({ a }: { a: any }) {
  const t = useT();
  const lang = useLang();
  const router = useRouter();
  const set = async (status: string) => { await patch({ type: "appointment", id: a.id, status }); router.refresh(); };
  return (
    <li className="rounded-lg border border-line p-2 text-sm">
      <div className="flex justify-between"><b>{a.display}</b><Badge tone={a.status === "confirmed" ? "green" : a.status === "done" ? "gray" : "amber"}>{a.status}</Badge></div>
      <div className="text-xs text-muted">{a.kind} · <When iso={a.starts_at} /></div>
      {a.notes && <div className="text-xs mt-1">{a.notes}</div>}
      <div className="mt-1 flex gap-1">
        {a.status !== "confirmed" && <button onClick={() => set("confirmed")} className="btn-ghost !py-0.5 text-xs">{t("تأكيد", "Confirm")}</button>}
        <button onClick={() => set("done")} className="btn-ghost !py-0.5 text-xs">{t("تم", "Done")}</button>
      </div>
    </li>
  );
}
