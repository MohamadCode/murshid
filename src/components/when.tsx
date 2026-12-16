"use client";
import { useLang } from "./providers";
/** Date/time rendered in Riyadh time; suppresses SSR/client locale differences. */
export function When({ iso, date = false }: { iso: string | Date; date?: boolean }) {
  const lang = useLang();
  const d = new Date(iso);
  const s = d.toLocaleString(lang === "ar" ? "ar-SA" : "en-GB", { timeZone: "Asia/Riyadh", dateStyle: "medium", ...(date ? {} : { timeStyle: "short" }) });
  return <time dateTime={d.toISOString()} suppressHydrationWarning>{s}</time>;
}
