"use client";
import { useState } from "react";
import { useT } from "@/components/providers";
export function Rsvp({ id, going }: { id: number; going: boolean }) {
  const t = useT();
  const [g, setG] = useState(going);
  return (
    <button onClick={async () => { const r = await fetch("/api/events", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ event_id: id }) }); setG((await r.json()).going); }} className={g ? "btn-dark !py-1" : "btn-primary !py-1"}>
      {g ? `${t("مسجّل", "Going")}` : t("سأحضر (+١٠ نقاط)", "Attend (+10 pts)")}
    </button>
  );
}
