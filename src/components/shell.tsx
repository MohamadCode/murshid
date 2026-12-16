"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useLang, useT, applyA11y, type A11yPrefs } from "./providers";
import { Icon } from "./icons";

export type NavLink = { href: string; label: string; short?: string; icon: string; group: string; badge?: number };

/** أطول رابط يسبق المسار الحالي هو النشط (حتى لا تتعارض /library/admin مع /library). */
function useActive(items: { href: string }[]) {
  const path = usePathname() || "/";
  const hit = items
    .map((i) => i.href)
    .filter((h) => path === h || path.startsWith(h + "/"))
    .sort((a, b) => b.length - a.length)[0];
  return (href: string) => href === hit;
}

/* ----------------------------------------------------------- side drawer */

export function NavList({ items, groups, onNavigate }: { items: NavLink[]; groups: [string, string][]; onNavigate?: () => void }) {
  const t = useT();
  const active = useActive(items);
  return (
    <nav aria-label={t("القائمة الرئيسية", "Main navigation")}>
      {groups.map(([id, label], gi) => {
        const group = items.filter((i) => i.group === id);
        if (!group.length) return null;
        return (
          <div key={id} className={gi ? "mt-5" : ""}>
            <div className="mb-1.5 px-3 text-[12px] font-semibold text-muted">{label}</div>
            <ul className="space-y-0.5">
              {group.map((i) => {
                const on = active(i.href);
                return (
                  <li key={i.href}>
                    <Link href={i.href} onClick={onNavigate} aria-current={on ? "page" : undefined} className="nav-item group">
                      <Icon name={i.icon} size={18} className={`transition-transform duration-300 group-hover:scale-110 ${on ? "text-brand" : "text-muted"}`} />
                      <span className="min-w-0 flex-1 truncate">{i.label}</span>
                      {i.badge ? (
                        <span className="grid h-5 min-w-5 place-items-center rounded-full bg-accent px-1.5 text-[11px] font-bold tabular text-on-fill">{i.badge}</span>
                      ) : null}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
    </nav>
  );
}

/* --------------------------------------------------- mobile bottom tab bar */

export function BottomTabs({ items, onMore }: { items: NavLink[]; onMore: () => void }) {
  const t = useT();
  const active = useActive(items);
  return (
    <nav
      aria-label={t("التنقل السريع", "Quick navigation")}
      className="no-print fixed inset-x-0 bottom-0 z-40 border-t border-line/70 bg-surface pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_24px_-16px_rgb(22_22_26/0.25)] md:hidden"
    >
      <ul className="grid grid-cols-5">
        {items.slice(0, 4).map((i) => {
          const on = active(i.href);
          return (
            <li key={i.href}>
              <Link
                href={i.href}
                aria-current={on ? "page" : undefined}
                className={`flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px] leading-4 ${on ? "font-bold text-brand" : "text-muted"}`}
              >
                <span className={`relative grid h-7 w-12 place-items-center rounded-full transition-colors ${on ? "bg-brand-soft" : ""}`}>
                  <Icon name={i.icon} size={21} />
                  {i.badge ? <span className="absolute end-2 top-0 h-1.5 w-1.5 rounded-full bg-accent" aria-hidden /> : null}
                </span>
                <span className="max-w-full truncate px-0.5">{i.short || i.label}</span>
              </Link>
            </li>
          );
        })}
        <li>
          <button onClick={onMore} className="flex min-h-14 w-full flex-col items-center justify-center gap-0.5 text-[11px] leading-4 text-muted">
            <span className="grid h-7 w-12 place-items-center"><Icon name="dots" size={21} /></span>
            {t("المزيد", "More")}
          </button>
        </li>
      </ul>
    </nav>
  );
}

/* ---------------------------------------------------------- the whole shell */

export function Shell({
  items, groups, tabs, brandTitle, brandSub, children,
}: {
  items: NavLink[]; groups: [string, string][]; tabs: NavLink[];
  brandTitle: string; brandSub: string; children: React.ReactNode;
}) {
  const t = useT();
  const path = usePathname();
  const [drawer, setDrawer] = useState(false);

  useEffect(() => { setDrawer(false); }, [path]);
  useEffect(() => {
    document.body.style.overflow = drawer ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [drawer]);
  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setDrawer(false);
    addEventListener("keydown", esc);
    return () => removeEventListener("keydown", esc);
  }, []);

  const brand = (
    <Link href="/dashboard" className="flex items-center gap-2.5 px-2 py-1">
      <BrandMark size={34} />
      <span className="min-w-0">
        <span className="block truncate font-display font-bold leading-tight text-ink">{brandTitle}</span>
        <span className="block truncate text-[12px] leading-5 text-muted">{brandSub}</span>
      </span>
    </Link>
  );

  return (
    <>
      {/* desktop rail */}
      <aside className="no-print sticky top-0 hidden h-screen w-[17rem] shrink-0 overflow-y-auto border-e border-line bg-surface p-4 md:block">
        <div className="mb-5">{brand}</div>
        <NavList items={items} groups={groups} />
      </aside>

      {/* mobile drawer */}
      {drawer && (
        <div className="fixed inset-0 z-50 md:hidden" role="dialog" aria-modal="true" aria-label={t("القائمة", "Menu")}>
          <button className="absolute inset-0 animate-fade bg-scrim" onClick={() => setDrawer(false)} aria-label={t("إغلاق القائمة", "Close menu")} />
          <div className="animate-side absolute inset-y-0 start-0 flex w-[86%] max-w-sm flex-col bg-surface shadow-lift [--slide-from:-1.5rem]">
            <div className="flex h-14 items-center justify-between border-b border-line px-3">
              {brand}
              <button onClick={() => setDrawer(false)} className="grid h-10 w-10 place-items-center rounded-lg text-ink-2 hover:bg-paper-2" aria-label={t("إغلاق", "Close")}>
                <Icon name="close" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-3 py-4">
              <NavList items={items} groups={groups} onNavigate={() => setDrawer(false)} />
            </div>
          </div>
        </div>
      )}

      {children}
      <BottomTabs items={tabs} onMore={() => setDrawer(true)} />
    </>
  );
}

/** علامة مُرشد: حرف م على البرتقالي، مع نقطة صغيرة تمثّل «الخطوة التالية». */
export function BrandMark({ size = 32 }: { size?: number }) {
  return (
    <span
      aria-hidden
      className="relative grid shrink-0 place-items-center rounded-[10px] bg-brand font-display font-bold text-on-fill"
      style={{ width: size, height: size, fontSize: size * 0.6, lineHeight: 1 }}
    >
      <span className="-mt-[0.16em]">م</span>
      <span className="absolute end-[18%] top-[18%] h-[17%] w-[17%] rounded-full bg-on-fill" />
    </span>
  );
}

/* ------------------------------------------------------------- top toolbar */

const iconBtn = "grid h-10 w-10 place-items-center rounded-lg text-ink-2 transition-colors hover:bg-paper-2 hover:text-ink";

export function Toolbar({ unread }: { unread: number }) {
  const t = useT();
  const lang = useLang();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [theme, setTheme] = useState<"auto" | "light" | "dark">("auto");

  useEffect(() => {
    const saved = (localStorage.getItem("murshid-theme") as "auto" | "light" | "dark" | null) || "auto";
    setTheme(saved);
    applyTheme(saved);
  }, []);

  const cycle = () => {
    const next = theme === "auto" ? "dark" : theme === "dark" ? "light" : "auto";
    setTheme(next);
    applyTheme(next);
    try { localStorage.setItem("murshid-theme", next); } catch {}
  };

  const switchLang = () => {
    document.cookie = `lang=${lang === "ar" ? "en" : "ar"};path=/;max-age=31536000`;
    router.refresh();
  };
  const logout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  };
  const readPage = () => {
    const synth = window.speechSynthesis;
    if (!synth) return;
    if (synth.speaking) return synth.cancel();
    const main = document.getElementById("main");
    const u = new SpeechSynthesisUtterance((main?.innerText || "").slice(0, 4000));
    u.lang = document.documentElement.lang === "en" ? "en-US" : "ar-SA";
    synth.speak(u);
  };

  const themeIcon = theme === "dark" ? "moon" : theme === "light" ? "sun" : "contrast";
  const themeLabel = theme === "dark" ? t("داكن", "Dark") : theme === "light" ? t("فاتح", "Light") : t("تلقائي", "Auto");

  return (
    <div className="flex items-center gap-0.5">
      <button onClick={() => setOpen(true)} className={`${iconBtn} max-sm:hidden`} aria-label={t("إعدادات الإتاحة", "Accessibility settings")} title={t("الإتاحة", "Accessibility")}>
        <Icon name="access" />
      </button>
      <button onClick={readPage} className={`${iconBtn} max-sm:hidden`} aria-label={t("قراءة الصفحة بصوت", "Read page aloud")} title={t("قراءة صوتية", "Read aloud")}>
        <Icon name="speaker" />
      </button>
      <button onClick={cycle} className={iconBtn} aria-label={`${t("المظهر", "Theme")}: ${themeLabel}`} title={`${t("المظهر", "Theme")}: ${themeLabel}`}>
        <Icon name={themeIcon} />
      </button>
      <Link href="/notifications" className={`${iconBtn} relative`} aria-label={t("الإشعارات", "Notifications")}>
        <Icon name="bell" />
        {unread > 0 && (
          <span className="absolute end-1.5 top-1.5 grid h-4 min-w-4 place-items-center rounded-full bg-accent px-1 text-[10px] font-bold leading-none tabular text-on-fill">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </Link>
      <span className="mx-1 h-5 w-px bg-line max-sm:hidden" aria-hidden />
      <button onClick={switchLang} className="hidden h-9 rounded-lg px-2.5 text-xs font-bold text-ink-2 transition-colors hover:bg-paper-2 hover:text-ink sm:block">
        {lang === "ar" ? "EN" : "عربي"}
      </button>
      <button onClick={logout} className="inline-flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-xs font-bold text-ink-2 transition-colors hover:bg-paper-2 hover:text-ink">
        <Icon name="logout" size={16} />
        <span className="max-sm:hidden">{t("خروج", "Sign out")}</span>
      </button>
      {open && <A11yDialog onClose={() => setOpen(false)} />}
    </div>
  );
}

function applyTheme(mode: "auto" | "light" | "dark") {
  const el = document.documentElement;
  el.classList.remove("theme-light");
  if (mode === "dark") el.dataset.theme = "dark";
  else if (mode === "light") { el.dataset.theme = "light"; el.classList.add("theme-light"); }
  else {
    const dark = window.matchMedia?.("(prefers-color-scheme: dark)").matches;
    el.dataset.theme = dark ? "dark" : "light";
  }
}

export function A11yDialog({ onClose }: { onClose: () => void }) {
  const t = useT();
  const [p, setP] = useState<A11yPrefs>({});
  useEffect(() => {
    try { setP(JSON.parse(localStorage.getItem("murshid-a11y") || "{}")); } catch {}
  }, []);
  const update = (n: A11yPrefs) => {
    setP(n);
    applyA11y(n);
    try { localStorage.setItem("murshid-a11y", JSON.stringify(n)); } catch {}
  };
  const toggle = (k: keyof A11yPrefs, label: string) => (
    <label className="flex cursor-pointer items-center justify-between gap-3 border-b border-line py-3 text-[15px] last:border-0">
      <span>{label}</span>
      <input type="checkbox" className="!h-5 !w-5" checked={!!p[k]} onChange={(e) => update({ ...p, [k]: e.target.checked })} />
    </label>
  );
  const sizes = [["normal", "A"], ["large", "A+"], ["xlarge", "A++"]] as const;
  return (
    <div
      role="dialog" aria-modal="true" aria-label={t("إعدادات الإتاحة", "Accessibility settings")}
      className="fixed inset-0 z-50 grid animate-fade place-items-end bg-scrim p-0 sm:place-items-center sm:p-4"
      onClick={onClose}
    >
      <div className="animate-sheet card w-full max-w-sm !rounded-b-none sm:!rounded-b-[14px]" onClick={(e) => e.stopPropagation()}>
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-line sm:hidden" aria-hidden />
        <h2 className="mb-1 font-display text-lg font-bold">{t("إعدادات الإتاحة", "Accessibility settings")}</h2>
        <p className="mb-4 text-[13px] text-muted">{t("تُحفظ على هذا الجهاز وتُطبَّق على كل الصفحات.", "Saved on this device and applied everywhere.")}</p>
        <div className="label">{t("حجم الخط", "Text size")}</div>
        <div className="mb-3 grid grid-cols-3 gap-1 rounded-[10px] bg-paper-2 p-1" role="radiogroup" aria-label={t("حجم الخط", "Text size")}>
          {sizes.map(([s, l]) => {
            const on = p.size === s || (!p.size && s === "normal");
            return (
              <button
                key={s} role="radio" aria-checked={on} onClick={() => update({ ...p, size: s })}
                className={`min-h-9 rounded-md text-sm font-semibold ${on ? "bg-surface text-ink shadow-[0_0_0_1px_var(--color-line)]" : "text-ink-2 hover:text-ink"}`}
              >
                {l}
              </button>
            );
          })}
        </div>
        {toggle("contrast", t("تباين عالٍ", "High contrast"))}
        {toggle("dyslexia", t("تباعد مناسب لصعوبات القراءة", "Dyslexia-friendly spacing"))}
        {toggle("motion", t("تقليل الحركة", "Reduce motion"))}
        {toggle("links", t("إبراز الروابط بخط تحتها", "Underline links"))}
        <button onClick={onClose} className="btn-dark mt-4 w-full">{t("تم", "Done")}</button>
      </div>
    </div>
  );
}
