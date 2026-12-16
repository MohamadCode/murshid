import { requireUser } from "@/lib/auth";
import { getT } from "@/lib/i18n";
import { NAV, GROUPS } from "@/lib/nav";
import { q } from "@/lib/db";
import { aiEnabled } from "@/lib/claude";
import { UNIVERSITY } from "@/lib/university";
import { Shell, Toolbar, BrandMark, type NavLink } from "@/components/shell";
import { ViewAsBar } from "@/components/view-as";
import { canViewAs, viewedStudentId, studentOptions } from "@/lib/viewer";

export const dynamic = "force-dynamic";

/** The four destinations that earn a permanent slot on a phone, per role. */
const TAB_PRIORITY: Record<string, string[]> = {
  student: ["/dashboard", "/assistant", "/plan", "/internships"],
  faculty: ["/faculty", "/plan", "/admin/materials", "/map"],
  advisor: ["/advisor", "/plan", "/map", "/notifications"],
  counselor: ["/health", "/map", "/notifications", "/profile"],
  doctor: ["/health", "/map", "/notifications", "/profile"],
  dentist: ["/health", "/map", "/notifications", "/profile"],
  librarian: ["/library/admin", "/library", "/map", "/notifications"],
  security: ["/security", "/map", "/notifications", "/profile"],
  disability: ["/accessibility/admin", "/map", "/notifications", "/profile"],
  company: ["/partners", "/notifications", "/profile", "/map"],
  admin: ["/admin", "/admin/users", "/admin/audit", "/dashboard"],
};

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const { t, lang } = await getT();

  const visible = NAV.filter((n) => n.roles.some((r) => user.roles.includes(r)) || user.roles.includes("admin"));
  const [{ n: unread }] = await q<{ n: number }>(
    "select count(*)::int as n from notifications where user_id=$1 and not read",
    [user.id]
  );

  const items: NavLink[] = visible.map((i) => ({
    href: i.href,
    label: t(i.ar, i.en),
    short: t(i.shortAr || i.ar, i.shortEn || i.en),
    icon: i.icon,
    group: i.group,
    badge: i.href === "/notifications" ? unread : undefined,
  }));
  const groups: [string, string][] = Object.keys(GROUPS)
    .filter((g) => items.some((i) => i.group === g))
    .map((g) => [g, t(...GROUPS[g])]);

  const staffView = canViewAs(user);
  const [viewId, viewOptions] = staffView
    ? await Promise.all([viewedStudentId(user), studentOptions()])
    : [null, []];

  const wanted = TAB_PRIORITY[user.role] || [];
  const tabs: NavLink[] = [
    ...wanted.map((h) => items.find((i) => i.href === h)).filter(Boolean as any),
    ...items,
  ]
    .filter((i, idx, arr) => i && arr.findIndex((x) => x!.href === i!.href) === idx)
    .slice(0, 4) as NavLink[];

  return (
    <div className="screen-min-h md:flex">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:m-2 focus:rounded-lg focus:bg-surface focus:p-3 focus:shadow-e3">
        {t("تخطَّ إلى المحتوى", "Skip to content")}
      </a>

      <Shell
        items={items}
        groups={groups}
        tabs={tabs}
        brandTitle={t("مُرشد", "Murshid")}
        brandSub={t("منصة الطالب الجامعي", "University student platform")}
      >
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="no-print safe-top sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-line bg-surface/90 px-3 backdrop-blur-lg md:px-8">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="md:hidden"><BrandMark size={30} /></span>
              <div className="min-w-0 text-sm">
                <span className="text-muted">{t("مرحبًا،", "Hello,")} </span>
                <strong className="truncate text-ink">{(lang === "ar" ? user.name_ar : user.name_en).split(" ")[0]}</strong>
              </div>
            </div>
            <Toolbar unread={unread} />
          </header>

          {staffView && viewOptions.length > 0 && <ViewAsBar options={viewOptions} current={viewId} />}

          {!aiEnabled() && (
            <div data-demo-note className="no-print border-b border-warn/20 bg-warn-soft px-4 py-1.5 text-center text-2xs font-semibold text-warn md:px-8">
              {t("وضع العرض: خدمة المساعد غير مفعّلة، والإجابات تأتي من المحرك المدمج.", "Preview: the assistant service is off — answers come from the built-in engine.")}
            </div>
          )}

          <main id="main" className="page-enter mx-auto w-full max-w-7xl flex-1 px-4 pb-24 pt-5 md:px-8 md:pb-12 md:pt-8">
            {children}
          </main>
        </div>
      </Shell>
    </div>
  );
}
