"use client";
import { createContext, useContext, useEffect } from "react";
import type { Lang } from "@/lib/i18n";

const Ctx = createContext<Lang>("ar");

export function LangProvider({ lang, children }: { lang: Lang; children: React.ReactNode }) {
  useEffect(() => {
    try {
      const prefs = JSON.parse(localStorage.getItem("murshid-a11y") || "{}");
      applyA11y(prefs);
    } catch {}
  }, []);
  return <Ctx.Provider value={lang}>{children}</Ctx.Provider>;
}

export function useLang() {
  return useContext(Ctx);
}
export function useT() {
  const lang = useContext(Ctx);
  return (ar: string, en: string) => (lang === "ar" ? ar : en);
}

export type A11yPrefs = { size?: "normal" | "large" | "xlarge"; contrast?: boolean; dyslexia?: boolean; motion?: boolean; links?: boolean };
export function applyA11y(p: A11yPrefs) {
  const c = document.documentElement.classList;
  c.toggle("a11y-large", p.size === "large");
  c.toggle("a11y-xlarge", p.size === "xlarge");
  c.toggle("a11y-contrast", !!p.contrast);
  c.toggle("a11y-dyslexia", !!p.dyslexia);
  c.toggle("a11y-motion", !!p.motion);
  c.toggle("a11y-links", !!p.links);
}
