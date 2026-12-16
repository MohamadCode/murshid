import Link from "next/link";
import { Counter } from "./counter";
import { Icon, Forward } from "./icons";
import { PageGlyph } from "./page-glyph";

/* ---------------------------------------------------------------- headers */

/** `tag` ما زال مقبولًا من مواضع الاستدعاء القديمة؛ يُعرض كسطر علوي هادئ. */
export function PageHeader({
  title, subtitle, children, tag,
}: { title: string; subtitle?: string; children?: React.ReactNode; tag?: string }) {
  return (
    <header className="page-head mb-7 flex flex-wrap items-end justify-between gap-x-8 gap-y-4 md:mb-9">
      <div className="flex min-w-0 max-w-3xl items-start gap-4 md:gap-5">
        <PageGlyph />
        <div className="min-w-0">
          {tag && <div className="mb-1 text-[13px] font-semibold text-brand">{tag}</div>}
          <h1 className="font-display text-[1.75rem] font-bold leading-[1.3] text-balance text-ink md:text-[2.35rem]">{title}</h1>
          {subtitle && <p className="mt-2.5 max-w-2xl text-pretty text-[15px] leading-7 text-ink-2">{subtitle}</p>}
        </div>
      </div>
      {children && <div className="no-print flex flex-wrap items-center gap-2">{children}</div>}
    </header>
  );
}

export function SectionTitle({ children, action }: { children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="mb-2.5 flex items-center justify-between gap-3">
      <h2 className="text-[13px] font-semibold text-muted">{children}</h2>
      {action}
    </div>
  );
}

/** رابط صغير على مستوى القسم، يوضع في خانة `action` داخل البطاقة. */
export function SectionLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="inline-flex items-center gap-1 text-[13px] font-semibold text-brand underline-offset-4 hover:underline">
      {children}
      <Forward size={14} />
    </Link>
  );
}

/* ----------------------------------------------------------------- panels */

export function Card({
  title, children, className = "", action, tone, subtitle,
}: {
  title?: React.ReactNode; children: React.ReactNode; className?: string;
  action?: React.ReactNode; tone?: "brand" | "ok" | "warn" | "bad" | "info"; subtitle?: React.ReactNode;
}) {
  const edge = tone
    ? { brand: "!border-brand/40", ok: "!border-green-300", warn: "!border-amber-300", bad: "!border-red-300", info: "!border-blue-300" }[tone]
    : "";
  return (
    <section className={`card ${edge} ${className}`}>
      {(title || action) && (
        <div className="mb-3 flex items-start justify-between gap-3">
          <div className="min-w-0">
            {title && <h2 className="font-display text-[1.15rem] font-bold leading-8 text-ink">{title}</h2>}
            {subtitle && <p className="text-[13.5px] leading-6 text-muted">{subtitle}</p>}
          </div>
          {action && <div className="shrink-0 pt-1 text-sm">{action}</div>}
        </div>
      )}
      {children}
    </section>
  );
}
export const Section = Card;

export function Stat({
  label, value, hint, tone = "default", icon,
}: {
  label: string; value: React.ReactNode; hint?: string;
  tone?: "default" | "good" | "warn" | "bad"; icon?: string;
}) {
  const color = { default: "text-ink", good: "text-green-700", warn: "text-amber-700", bad: "text-red-600" }[tone];
  const numeric = typeof value === "number" || (typeof value === "string" && /^-?\d+(\.\d+)?$/.test(value));
  return (
    <div className="card !p-4">
      <div className="flex items-start justify-between gap-2">
        <div className="text-[13px] leading-5 text-muted">{label}</div>
        {icon && <Icon name={icon} size={18} className="mt-0.5 text-brand/70" />}
      </div>
      <div className={`mt-1 text-[1.6rem] font-bold leading-tight tabular ${color}`}>
        {numeric ? <Counter to={Number(value)} /> : value}
      </div>
      {hint && <div className="mt-1 text-xs leading-5 text-muted">{hint}</div>}
    </div>
  );
}

/** صف أرقام داخل لوح واحد، يفصل بينها خطوط رفيعة. */
export function Figures({ children, cols = 4, className = "" }: { children: React.ReactNode; cols?: 2 | 3 | 4; className?: string }) {
  const c = { 2: "grid-cols-2", 3: "grid-cols-3", 4: "grid-cols-2 lg:grid-cols-4" }[cols];
  return <div className={`panel mb-6 grid overflow-hidden [&>*]:border-line-soft max-lg:[&>*:nth-child(n+3)]:border-t lg:divide-x lg:divide-line-soft rtl:lg:divide-x-reverse ${c} ${className}`}>{children}</div>;
}

/* ------------------------------------------------------------------ atoms */

const tones: Record<string, string> = {
  gray: "bg-paper-2 text-ink-2",
  green: "bg-green-50 text-green-800",
  amber: "bg-amber-50 text-amber-800",
  red: "bg-red-50 text-red-700",
  blue: "bg-blue-50 text-blue-800",
  brand: "bg-brand-soft text-brand-dark",
  dark: "bg-ink text-paper",
};
export function Badge({ children, tone = "gray" }: { children: React.ReactNode; tone?: keyof typeof tones | string }) {
  return <span className={`chip ${tones[tone] || tones.gray}`}>{children}</span>;
}

/** حالة كنص مع نقطة ملوّنة صغيرة — أهدأ من الشارة. */
export function StatusText({ children, tone = "gray" }: { children: React.ReactNode; tone?: "green" | "amber" | "red" | "gray" | "brand" }) {
  const dot = { green: "bg-green-600", amber: "bg-amber-500", red: "bg-red-600", gray: "bg-gray-400", brand: "bg-brand" }[tone];
  const txt = { green: "text-green-800", amber: "text-amber-800", red: "text-red-700", gray: "text-ink-2", brand: "text-brand-dark" }[tone];
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap text-[13px] font-semibold ${txt}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${dot}`} aria-hidden />
      {children}
    </span>
  );
}

export function Progress({ value, tone = "brand", label }: { value: number; tone?: "brand" | "green" | "red" | "amber"; label?: string }) {
  const c = { brand: "bg-brand", green: "bg-green-600", red: "bg-red-600", amber: "bg-amber-500" }[tone];
  const v = Math.max(0, Math.min(100, Number(value) || 0));
  return (
    <div
      className="h-1.5 w-full overflow-hidden rounded-full bg-line"
      role="progressbar" aria-label={label} aria-valuenow={Math.round(v)} aria-valuemin={0} aria-valuemax={100}
    >
      <div className={`bar-grow h-full rounded-full ${c}`} style={{ width: `${v}%` }} />
    </div>
  );
}

export function Empty({ children, icon = "inbox" }: { children: React.ReactNode; icon?: string }) {
  return (
    <div className="rounded-[14px] border border-dashed border-line-strong/40 bg-surface/60 px-4 py-9 text-center">
      <Icon name={icon} size={26} className="mx-auto text-line-strong" />
      <div className="mt-2 text-sm text-muted">{children}</div>
    </div>
  );
}

export function Skeleton({ className = "h-4 w-full" }: { className?: string }) {
  return <div className={`skeleton ${className}`} aria-hidden />;
}

export function LinkCard({ href, title, desc, icon = "arrow" }: { href: string; title: string; desc: string; icon?: string }) {
  return (
    <Link href={href} className="card-link group p-4">
      <div className="flex items-start gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-[12px] bg-brand-soft text-brand transition-transform duration-300 group-hover:scale-110" aria-hidden>
          <Icon name={icon} size={20} />
        </span>
        <div className="min-w-0 flex-1">
          <div className="font-bold leading-snug text-ink transition-colors group-hover:text-brand">{title}</div>
          <div className="mt-0.5 text-xs leading-5 text-muted">{desc}</div>
        </div>
        <Forward className="mt-1 text-line-strong transition-colors group-hover:text-brand" />
      </div>
    </Link>
  );
}

/** شريط قصير للتنبيهات والملاحظات. */
export function Notice({
  tone = "info", title, children, icon,
}: { tone?: "info" | "warn" | "bad" | "ok" | "brand"; title?: React.ReactNode; children: React.ReactNode; icon?: string }) {
  const map = {
    info: "border-line bg-paper-2 text-ink-2",
    warn: "border-amber-200 bg-amber-50 text-amber-900",
    bad: "border-red-200 bg-red-50 text-red-800",
    ok: "border-green-200 bg-green-50 text-green-900",
    brand: "border-brand/25 bg-brand-soft text-brand-dark",
  }[tone];
  const fallback = { info: "info", warn: "alert", bad: "alert", ok: "check", brand: "spark" }[tone];
  return (
    <div role={tone === "bad" ? "alert" : undefined} className={`flex gap-3 rounded-[12px] border px-4 py-3 text-sm leading-6 ${map}`}>
      <Icon name={icon || fallback} size={18} className="mt-0.5 opacity-80" />
      <div className="min-w-0">
        {title && <div className="font-bold">{title}</div>}
        <div className={title ? "mt-0.5" : ""}>{children}</div>
      </div>
    </div>
  );
}

export function riskTone(level: string) {
  return level === "high" ? "red" : level === "medium" ? "amber" : "green";
}

/* ------------------------------------------------------- journey primitives */

export type StageState = "done" | "current" | "upcoming";

/** خط المراحل: عُقد مرقّمة على مسار. رأسي على الجوال، أفقي من md. */
export function Journey({ stages, hereLabel }: { stages: { label: string; meta?: string; state: StageState; progress?: number }[]; hereLabel: string }) {
  return (
    <ol className="grid gap-0 md:grid-cols-4">
      {stages.map((s, i) => {
        const fill = s.state === "done" ? 100 : s.state === "current" ? Math.max(6, Math.min(100, s.progress ?? 0)) : 0;
        const last = i === stages.length - 1;
        return (
          <li key={i} className="relative ps-12 pb-7 last:pb-0 md:ps-0 md:pb-0 md:pe-6 md:pt-12" aria-current={s.state === "current" ? "step" : undefined}>
            <span className={`absolute start-[13px] bottom-0 top-8 w-[3px] rounded-full bg-line md:start-8 md:end-0 md:bottom-auto md:top-[13px] md:h-[3px] md:w-auto ${last ? "hidden" : ""}`} aria-hidden />
            <span
              className={`absolute start-[13px] top-8 h-[var(--p)] w-[3px] rounded-full bg-brand md:start-8 md:top-[13px] md:h-[3px] md:w-[calc((100%-2rem)*var(--f))] ${last ? "hidden" : ""}`}
              style={{ ["--p" as string]: `${fill}%`, ["--f" as string]: fill / 100 }}
              aria-hidden
            />
            <span
              aria-hidden
              className={`absolute start-0 top-0 grid h-[29px] w-[29px] place-items-center rounded-full text-[13px] font-bold tabular ${
                s.state === "done"
                  ? "bg-brand text-on-fill"
                  : s.state === "current"
                    ? "bg-surface text-brand ring-[3px] ring-brand"
                    : "border-2 border-line-strong/50 bg-surface text-muted"
              }`}
            >
              {s.state === "done" ? <Icon name="check" size={14} strokeWidth={3} /> : i + 1}
            </span>
            <div className={`text-[15px] leading-6 ${s.state === "upcoming" ? "font-semibold text-muted" : "font-bold text-ink"}`}>{s.label}</div>
            {s.state === "current" && <div className="mt-0.5 inline-block rounded-full bg-accent-soft px-2 text-[12.5px] font-semibold leading-6 text-accent">{hereLabel}</div>}
            {s.meta && <div className="mt-0.5 text-[13px] leading-5 text-muted">{s.meta}</div>}
          </li>
        );
      })}
    </ol>
  );
}

/** المتطلبات كقائمة تحقّق؛ أول بند غير مكتمل يُعلَّم كالخطوة التالية. */
export function Checklist({ items, nextLabel, markNext = true }: { items: { label: string; meta?: string; done: boolean; href?: string }[]; nextLabel?: string; markNext?: boolean }) {
  const nextIdx = markNext ? items.findIndex((x) => !x.done) : -1;
  return (
    <ul className="-mx-2 divide-y divide-line-soft">
      {items.map((it, i) => {
        const isNext = i === nextIdx;
        const body = (
          <>
            <span
              aria-hidden
              className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full ${it.done ? "bg-brand text-on-fill" : isNext ? "ring-2 ring-inset ring-accent" : "border-[1.5px] border-line-strong/60"}`}
            >
              {it.done && <Icon name="check" size={12} strokeWidth={3} />}
            </span>
            <span className="min-w-0 flex-1">
              <span className={`block text-[15px] leading-6 ${it.done ? "text-ink-2" : "font-semibold text-ink"}`}>{it.label}</span>
              {it.meta && <span className="block text-[13px] leading-5 text-muted">{it.meta}</span>}
            </span>
            {isNext && nextLabel && <span className="shrink-0 rounded-full bg-accent-soft px-2 text-[12.5px] font-semibold leading-6 text-accent">{nextLabel}</span>}
            {it.href && !it.done && <Forward className="mt-1 shrink-0 text-muted group-hover:text-brand" />}
          </>
        );
        return (
          <li key={i}>
            {it.href && !it.done ? (
              <Link href={it.href} className="group flex items-start gap-3 rounded-lg px-2 py-3 transition-colors hover:bg-paper-2">{body}</Link>
            ) : (
              <div className="flex items-start gap-3 px-2 py-3">{body}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

/** أهم إجراء الآن: قسم له عنوانه، والتأكيد يأتي من الخط والزر لا من شريط ملوّن. */
export function NextStep({ heading, title, desc, href, cta, action, secondary, id = "next-step" }: { heading: string; title: string; desc?: React.ReactNode; href?: string; cta?: string; action?: React.ReactNode; secondary?: React.ReactNode; id?: string }) {
  return (
    <section aria-labelledby={id} className="relative overflow-hidden rounded-[16px] border border-line/70 bg-surface p-5 shadow-lift md:p-7">
      <div className="flex items-start gap-4">
        <span aria-hidden className="mt-1 hidden h-11 w-11 shrink-0 place-items-center rounded-full bg-accent-soft text-accent sm:grid">
          <Forward size={20} />
        </span>
        <div className="min-w-0 flex-1 md:flex md:items-center md:justify-between md:gap-10">
          <div className="min-w-0 md:max-w-xl">
            <h2 id={id} className="text-[14px] font-bold text-accent">{heading}</h2>
            <p className="mt-1 font-display text-[1.3rem] font-bold leading-9 text-balance text-ink md:text-[1.55rem] md:leading-[2.5rem]">{title}</p>
            {desc && <div className="mt-1.5 text-[15px] leading-7 text-ink-2">{desc}</div>}
          </div>
          <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 md:mt-0 md:max-w-xs md:justify-end">
            {action ?? (href && cta && (
              <Link href={href} className="btn-primary !min-h-11 !px-5">
                {cta}
                <Forward size={16} />
              </Link>
            ))}
            {secondary}
          </div>
        </div>
      </div>
    </section>
  );
}
