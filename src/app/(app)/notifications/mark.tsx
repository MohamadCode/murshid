"use client";
import { useRouter } from "next/navigation";
import { useT } from "@/components/providers";
export function MarkRead() {
  const t = useT();
  const router = useRouter();
  return <button className="btn-ghost" onClick={async () => { await fetch("/api/notifications", { method: "PATCH" }); router.refresh(); }}>{t("تعليم الكل كمقروء", "Mark all read")}</button>;
}
