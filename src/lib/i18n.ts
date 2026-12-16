import { cookies } from "next/headers";
export type Lang = "ar" | "en";
export async function getLang(): Promise<Lang> {
  return (await cookies()).get("lang")?.value === "en" ? "en" : "ar";
}
/** Server-side translator: t("عربي", "English") */
export async function getT() {
  const lang = await getLang();
  return { lang, t: (ar: string, en: string) => (lang === "ar" ? ar : en) };
}
