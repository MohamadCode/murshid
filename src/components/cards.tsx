"use client";
import Link from "next/link";
import { useT, useLang } from "./providers";
import { Badge, Progress, riskTone } from "./ui";
import { ScheduleGrid } from "./schedule-grid";
import { Boundary } from "./boundary";
import { Icon, Forward } from "./icons";

/** Every accessor below is defensive: the payload comes from an LLM tool loop,
 * so a missing field must degrade the card, never break the page. */
const arr = (x: any): any[] => (Array.isArray(x) ? x : []);
const num = (x: any, d = 0): number => (Number.isFinite(Number(x)) ? Number(x) : d);
const str = (x: any): string => (x == null ? "" : String(x));

export function ResultCards({ cards }: { cards: { type: string; data: any }[] }) {
  const list = arr(cards).filter((c) => c && typeof c.type === "string");
  if (!list.length) return null;
  return (
    <div className="mt-2 space-y-2">
      {list.map((c, i) => (
        <Boundary key={i} label={`card:${c.type}`}>
          <One c={c} />
        </Boundary>
      ))}
    </div>
  );
}

function Box({ children, title, href, linkLabel }: { children: React.ReactNode; title: string; href?: string; linkLabel?: string }) {
  return (
    <div className="rounded-xl border border-line bg-paper p-3">
      <div className="mb-2 flex items-center justify-between text-xs font-bold text-muted">
        <span>{title}</span>
        {href && <Link className="inline-flex items-center gap-1 text-brand" href={href}>{linkLabel}<Forward size={13} /></Link>}
      </div>
      {children}
    </div>
  );
}

function One({ c }: { c: { type: string; data: any } }) {
  const t = useT();
  const lang = useLang();
  const d = c.data ?? {};
  const nm = (x: any) => str(lang === "ar" ? x?.name_ar ?? x?.name_en : x?.name_en ?? x?.name_ar);
  switch (c.type) {
    case "courses": {
      const list = arr(d.list);
      if (!list.length) return null;
      return (
        <Box title={t("المقررات المقترحة", "Recommended courses")} href="/advising" linkLabel={t("الإرشاد", "Advising")}>
          <ul className="space-y-1 text-sm">
            {list.map((r: any, i: number) => (
              <li key={str(r?.code) || i}>
                <b>{str(r?.code)}</b>{nm(r)} <span className="text-muted">({num(r?.credits)})</span>
                {arr(r?.reasons).length > 0 && (
                  <> — <span className="text-xs text-muted">{arr(r.reasons).map((x: any) => t(str(x?.ar), str(x?.en))).join(" · ")}</span></>
                )}
              </li>
            ))}
          </ul>
        </Box>
      );
    }
    case "risk": {
      const score = num(d.score);
      return (
        <Box title={t("مؤشر الخطر الأكاديمي", "Academic risk")} href="/advising" linkLabel={t("التفاصيل", "Details")}>
          <div className="flex items-center gap-3">
            <Badge tone={riskTone(str(d.level))}>{score}/100</Badge>
            <Progress value={score} tone={d.level === "high" ? "red" : d.level === "medium" ? "amber" : "green"} />
          </div>
          {arr(d.factors).length > 0 && (
            <ul className="mt-2 text-xs text-muted list-disc ps-4">
              {arr(d.factors).map((f: any, i: number) => <li key={i}>{t(str(f?.ar), str(f?.en))}</li>)}
            </ul>
          )}
        </Box>
      );
    }
    case "schedule": {
      const options = arr(d.options);
      const first = options[0];
      const sections = arr(first?.sections).filter((s: any) => s && s.days != null);
      return (
        <Box title={t("الجداول المقترحة", "Suggested timetables")} href="/schedule" linkLabel={t("المخطط", "Planner")}>
          {arr(d.problems).map((p: any, i: number) => <div key={i} className="text-xs text-red-600">{t(str(p?.ar ?? p), str(p?.en ?? p))}</div>)}
          {arr(d.warnings).map((p: any, i: number) => <div key={i} className="text-xs text-amber-700">{t(str(p?.ar ?? p), str(p?.en ?? p))}</div>)}
          {sections.length > 0 && <ScheduleGrid sections={sections} compact />}
          {options.length > 1 && (
            <div className="text-xs text-muted mt-1">{t(`+ ${options.length - 1} بدائل أخرى في صفحة المخطط`, `+ ${options.length - 1} more options in the planner`)}</div>
          )}
          {!sections.length && arr(d.problems).length === 0 && (
            <div className="text-xs text-muted">{t("لا توجد شُعب متاحة لهذه المواد.", "No available sections for these courses.")}</div>
          )}
        </Box>
      );
    }
    case "location": {
      const h = arr(d.hits)[0];
      if (!h) return null;
      const b = str(h.building_code || h.code);
      return (
        <Box title={t("الموقع في الحرم", "Campus location")} href={`/map?b=${encodeURIComponent(b)}${h.room_no ? `&r=${encodeURIComponent(str(h.room_no))}` : ""}`} linkLabel={t("افتح الخريطة", "Open map")}>
          <div className="text-sm"> <b>{nm(h)}</b> — {b}{h.room_no ? `-${str(h.room_no)}` : ""} {h.floor ? t(`(الدور ${str(h.floor)})`, `(floor ${str(h.floor)})`) : ""}</div>
          {d.route && <div className="text-xs text-muted">{num(d.route.meters)} {t("متر", "m")} · {num(d.route.minutes)} {t("دقيقة", "min")}</div>}
        </Box>
      );
    }
    case "books": {
      const list = arr(d).slice(0, 5);
      if (!list.length) return null;
      return (
        <Box title={t("من المكتبة", "From the library")} href="/library" linkLabel={t("المكتبة", "Library")}>
          <ul className="text-sm space-y-1">
            {list.map((b: any, i: number) => (
              <li key={str(b?.id) || i}> <b>{str(b?.title)}</b> <span className="text-muted text-xs">— {str(b?.author)}</span>
                <Badge tone={num(b?.available) > 0 ? "green" : "amber"}>{num(b?.available) > 0 ? t("متاح", "Available") : t("انتظار", "Waitlist")}</Badge>
              </li>
            ))}
          </ul>
        </Box>
      );
    }
    case "scholarships": {
      const list = arr(d);
      if (!list.length) return null;
      return (
        <Box title={t("المنح المطابقة", "Matching scholarships")} href="/scholarships" linkLabel={t("كل المنح", "All")}>
          <ul className="text-sm space-y-1">
            {list.map((s: any, i: number) => {
              const st = str(s?.elig?.status);
              return (
                <li key={str(s?.id) || i}>
                  <Badge tone={st === "eligible" ? "green" : st === "partial" ? "amber" : "gray"}>
                    {st === "eligible" ? t("مؤهل", "Eligible") : st === "partial" ? t("جزئي", "Partial") : t("غير مؤهل", "Not eligible")}
                  </Badge>{nm(s)}
                </li>
              );
            })}
          </ul>
        </Box>
      );
    }
    case "opportunities": {
      const list = arr(d);
      if (!list.length) return null;
      return (
        <Box title={t("الفرص المطابقة", "Matching opportunities")} href="/internships" linkLabel={t("كل الفرص", "All")}>
          <ul className="text-sm space-y-1">
            {list.map((o: any, i: number) => (
              <li key={str(o?.id) || i}>
                <Badge tone="brand">{num(o?.match?.score)}%</Badge>{str(o?.title)} <span className="text-xs text-muted">— {str(o?.company_name)}</span>
              </li>
            ))}
          </ul>
        </Box>
      );
    }
    case "career": {
      const p = num(d.percent);
      return (
        <Box title={t("الجاهزية المهنية", "Career readiness")} href="/career" linkLabel={t("المسار المهني", "Career")}>
          <div className="flex items-center gap-2"><b>{p}%</b><Progress value={p} /></div>
          {arr(d.missing).length > 0 && <div className="text-xs mt-1">{t("مهارات ناقصة:", "Missing skills:")} {arr(d.missing).map(str).join("، ")}</div>}
        </Box>
      );
    }
    case "partners": {
      const partners = arr(d.partners).slice(0, 4);
      const tutors = arr(d.tutors);
      if (!partners.length && !tutors.length) return null;
      return (
        <Box title={t(`زملاء مذاكرة ${str(d.code)}`, `Study partners ${str(d.code)}`)} href="/connect" linkLabel={t("زملاء الدراسة", "Peers")}>
          <ul className="text-sm">
            {partners.map((p: any, i: number) => <li key={str(p?.id) || i}>{nm(p)} <Badge tone="brand">{num(p?.score)}%</Badge></li>)}
          </ul>
          {tutors.length > 0 && <div className="text-xs mt-1">{t("مدرسون أقران:", "Peer tutors:")} {tutors.map((x: any) => nm(x)).join("، ")}</div>}
        </Box>
      );
    }
    case "crisis":
      return (
        <div className="rounded-xl border-2 border-red-500 bg-red-50 p-3 text-sm">
          <b>{t("مساعدة فورية", "Immediate help")}</b>
          <div className="mt-2 flex flex-wrap gap-2">
            <a href="tel:911" className="btn-primary !bg-red-600">911</a>
            <Link href="/wellbeing" className="btn-ghost">{t("مركز الإرشاد النفسي", "Counseling center")}</Link>
            <Link href="/map?b=A2" className="btn-ghost">{t("المركز الصحي A2", "Health center A2")}</Link>
          </div>
        </div>
      );
    case "wellbeing":
      return (
        <Box title={t("العافية", "Wellbeing")} href="/wellbeing" linkLabel={t("افتح", "Open")}>
          <div className="text-sm">{t("تمارين تنفس، ودعم نفسي، وحجز موعد مع المرشد النفسي.", "Breathing, support and counselling appointments.")}</div>
        </Box>
      );
  }
  return null;
}
