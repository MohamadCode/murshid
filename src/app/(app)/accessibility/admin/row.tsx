"use client";
import { When } from "@/components/when";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useT } from "@/components/providers";
import { Badge } from "@/components/ui";

export function RequestRow({ r }: { r: any }) {
  const t = useT();
  const router = useRouter();
  const [resp, setResp] = useState(r.response || "");
  const set = async (status: string) => {
    await fetch("/api/accessibility", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: r.id, status, response: resp }) });
    router.refresh();
  };
  return (
    <li className="rounded-xl border border-line p-3">
      <div className="flex justify-between gap-2"><b>{r.kind}</b><Badge tone={r.status === "approved" ? "green" : r.status === "rejected" ? "red" : "amber"}>{r.status}</Badge></div>
      <div className="text-xs text-muted">{r.display} · <When iso={r.created_at} date /></div>
      <p className="text-sm mt-1">{r.details}</p>
      <div className="mt-2 flex flex-wrap gap-2">
        <input className="input flex-1 !py-1" value={resp} onChange={(e) => setResp(e.target.value)} placeholder={t("رد للطالب", "Reply to student")} />
        <button onClick={() => set("approved")} className="btn-primary !py-1">{t("موافقة", "Approve")}</button>
        <button onClick={() => set("needs_info")} className="btn-ghost !py-1">{t("طلب معلومات", "Need info")}</button>
        <button onClick={() => set("rejected")} className="btn-ghost !py-1">{t("رفض", "Reject")}</button>
      </div>
    </li>
  );
}
