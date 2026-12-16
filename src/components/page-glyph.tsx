"use client";
import { usePathname } from "next/navigation";
import { NAV } from "@/lib/nav";
import { Icon } from "./icons";

/** أيقونة الصفحة الحالية من القائمة، كمربّع هادئ بجانب العنوان. */
export function PageGlyph() {
  const path = usePathname() || "/";
  const hit = NAV
    .filter((n) => path === n.href || path.startsWith(n.href + "/"))
    .sort((a, b) => b.href.length - a.href.length)[0];
  if (!hit) return null;
  return (
    <span className="glyph" aria-hidden>
      <Icon name={hit.icon} size={24} />
    </span>
  );
}
