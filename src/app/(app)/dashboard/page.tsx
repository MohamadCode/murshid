import { When } from "@/components/when";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { getT } from "@/lib/i18n";
import { q } from "@/lib/db";
import { getStudent, computeRisk, currentTermCourses } from "@/lib/academics";
import { viewStudent } from "@/lib/viewer";
import { matchedOpportunities, careerReadiness } from "@/lib/matching";
import { recommendBooks } from "@/lib/services";
import { CAREER_PATHS } from "@/lib/careers-data";
import { PageHeader, Card, Stat, Badge, Progress, riskTone, LinkCard, Empty, Notice } from "@/components/ui";
import { Digest } from "./digest";
import { minToTime, DAY_AR, DAY_EN } from "@/lib/text";

export default async function Dashboard({ searchParams }: { searchParams: Promise<{ denied?: string }> }) {
  const user = await requireUser(["student"]);
  const { t, lang } = await getT();
  const sp = await searchParams;
  const s = await viewStudent(user);
  const [risk, courses, opps, books, deadlines, events, broadcasts, apps, cv] = await Promise.all([
    computeRisk(s),
    currentTermCourses(user.id),
    matchedOpportunities(s),
    recommendBooks(user.id, CAREER_PATHS[s.career_goal || ""]?.skills || []),
    q<any>("select title_ar, title_en, date::text as date, kind, (date - current_date)::int as days from deadlines where date >= current_date order by date limit 5"),
    q<any>("select id, title_ar, title_en, club, starts_at, location from events where starts_at >= now() order by starts_at limit 3"),
    q<any>("select * from broadcasts where created_at > now() - interval '1 day' order by created_at desc limit 1"),
    q<any>("select count(*)::int as n from applications where student_id=$1", [user.id]),
    q<any>("select 1 from cvs where student_id=$1", [user.id]),
  ]);
  const readiness = careerReadiness(s, { applications: apps[0].n, events: 0, hasCv: cv.length > 0 });
  const todayKey = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"][new Date().getDay()];
  const today = courses.filter((c: any) => c.days?.includes(todayKey)).sort((a: any, b: any) => a.start_min - b.start_min);
  const nextDays = courses.filter((c: any) => c.days).sort((a: any, b: any) => a.start_min - b.start_min);
  const badges = [
    s.points >= 100 && t("متعاون", "Helper"),
    readiness.percent >= 50 && t("جاهز مهنيًا", "Career-ready"),
    cv.length > 0 && t("سيرة جاهزة", "CV ready"),
  ].filter(Boolean);

  return (
    <>
      {sp.denied && <div className="mb-4"><Notice tone="warn" icon="lock">{t("ليست لديك صلاحية لتلك الصفحة.", "You don't have access to that page.")}</Notice></div>}
      {broadcasts[0] && (
        <div className="mb-4"><Notice tone="bad" icon="megaphone" title={broadcasts[0].title}>{broadcasts[0].body}</Notice></div>
      )}
      <PageHeader tag={t("رحلتي الجامعية", "My university journey")} title={t(`أهلًا ${s.name_ar.split(" ")[0]} `, `Welcome, ${s.name_en.split(" ")[0]} `)} subtitle={`${lang === "ar" ? s.major_ar : s.major_en} · ${t("المستوى", "Level")} ${s.level} · ${s.student_no}`}>
        <Link href="/assistant" className="btn-primary">{t("اسأل مُرشد", "Ask Murshid")}</Link>
      </PageHeader>

      {s.is_new && (
        <Card className="mb-4 !bg-brand-soft" title={t("رحلة الطالب المستجد", "New student onboarding")}>
          <ul className="grid gap-1 text-sm sm:grid-cols-2">
            {[
              [t("تفعيل البريد الجامعي", "Activate university email"), "/profile"],
              [t("جولة في خريطة الحرم", "Campus map tour"), "/map?tour=1"],
              [t("استلام البطاقة الجامعية من A2", "Collect ID card at A2"), "/map?b=A2"],
              [t("الانضمام لمجموعة زملاء التخصص", "Join your major's peer group"), "/connect"],
              [t("التعرف على الأندية", "Discover clubs"), "/events"],
              [t("ضبط تفضيلات الإتاحة", "Set accessibility preferences"), "/accessibility"],
            ].map(([l, h]) => <li key={h}><Link href={h} className="hover:text-brand"> {l}</Link></li>)}
          </ul>
        </Card>
      )}

      {(today.length ? today : nextDays)[0] && (
        <Card className="mb-4 !border-brand/35 !bg-brand-soft/60 animate-rise" >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-2xs font-bold uppercase tracking-wide text-brand-dark">
                {today.length ? t("محاضرتك القادمة اليوم", "Your next class today") : t("أقرب محاضرة هذا الأسبوع", "Next class this week")}
              </div>
              <div className="mt-1 truncate text-lg font-bold">
                {(today.length ? today : nextDays)[0].course_code} — {lang === "ar" ? (today.length ? today : nextDays)[0].name_ar : (today.length ? today : nextDays)[0].name_en}
              </div>
              <div className="mt-0.5 text-sm text-muted">
                <span dir="ltr">{minToTime((today.length ? today : nextDays)[0].start_min)}–{minToTime((today.length ? today : nextDays)[0].end_min)}</span>
                {" · "}
                {(today.length ? today : nextDays)[0].days.map((d: string) => (lang === "ar" ? DAY_AR : DAY_EN)[d]).join("، ")}
              </div>
            </div>
            <Link
              href={`/map?b=${(today.length ? today : nextDays)[0].building_code}&r=${(today.length ? today : nextDays)[0].room_no}`}
              className="btn-primary shrink-0"
            >
               {(today.length ? today : nextDays)[0].building_code}-{(today.length ? today : nextDays)[0].room_no}
            </Link>
          </div>
        </Card>
      )}

      <div className="grid gap-3 grid-cols-2 lg:grid-cols-4 mb-6 stagger">
        <Stat label={t("المعدل التراكمي", "Cumulative GPA")} value={s.gpa.toFixed(2)} hint={s.prev_gpa ? t(`الفصل السابق ${s.prev_gpa}`, `Previous ${s.prev_gpa}`) : undefined} tone={s.gpa < 2 ? "bad" : s.gpa < 2.5 ? "warn" : "good"} />
        <Stat label={t("الساعات المنجزة", "Credits earned")} value={t(`${s.credits_done} من ${s.total_credits}`, `${s.credits_done} / ${s.total_credits}`)} hint={`${Math.round((s.credits_done / s.total_credits) * 100)}%`} />
        <Stat label={t("مؤشر الخطر الأكاديمي", "Academic risk")} value={<Badge tone={riskTone(risk.level)}>{risk.level === "high" ? t("مرتفع", "High") : risk.level === "medium" ? t("متوسط", "Medium") : t("منخفض", "Low")} · {risk.score}</Badge>} hint={t("تفاصيل في الإرشاد", "See advising")} />
        <Stat label={t("الجاهزية المهنية", "Career readiness")} value={`${readiness.percent}%`} hint={readiness.path ? t(readiness.path.ar, readiness.path.en) : undefined} />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-4">
          <Card title={t("محاضراتك", "Your classes")} action={<Link className="text-xs text-brand" href="/schedule">{t("الجدول", "Schedule")}</Link>}>
            {(today.length ? today : nextDays).length === 0 ? <Empty icon="calendar">{t("لا توجد محاضرات مسجّلة لهذا الفصل.", "No classes registered this term.")}</Empty> : (
              <>
                {!today.length && <p className="text-xs text-muted mb-2">{t("لا محاضرات اليوم — هذه محاضراتك هذا الأسبوع:", "No classes today — this week:")}</p>}
                <ul className="divide-y divide-line">
                  {(today.length ? today : nextDays).map((c: any) => (
                    <li key={c.course_code} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
                      <div><b>{c.course_code}</b> {lang === "ar" ? c.name_ar : c.name_en}<div className="text-xs text-muted">{c.days.map((d: string) => (lang === "ar" ? DAY_AR : DAY_EN)[d]).join("، ")} · <span dir="ltr">{minToTime(c.start_min)}–{minToTime(c.end_min)}</span></div></div>
                      <Link href={`/map?b=${c.building_code}&r=${c.room_no}`} className="btn-ghost !py-1 text-xs"> {c.building_code}-{c.room_no}</Link>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </Card>
          <Digest />
          <div className="grid gap-4 md:grid-cols-2">
            <Card title={t("فرص تناسبك", "Opportunities for you")} action={<Link className="text-xs text-brand" href="/internships">{t("الكل", "All")}</Link>}>
              <ul className="space-y-2 text-sm">
                {opps.slice(0, 4).map((o) => (
                  <li key={o.id}><div className="flex justify-between gap-2"><span>{o.title}</span><Badge tone="brand">{o.match.score}%</Badge></div><div className="text-xs text-muted">{o.company_name} · {o.deadline}</div></li>
                ))}
              </ul>
            </Card>
            <Card title={t("كتب مقترحة لمقرراتك", "Books for your courses")} action={<Link className="text-xs text-brand" href="/library">{t("المكتبة", "Library")}</Link>}>
              <ul className="space-y-2 text-sm">
                {books.slice(0, 4).map((b) => (
                  <li key={b.id}><div>{b.title}</div><div className="text-xs text-muted">{b.course_codes.join(", ")} · {b.available > 0 ? t("متاح", "available") : t("غير متاح", "unavailable")}</div></li>
                ))}
              </ul>
            </Card>
          </div>
        </div>
        <div className="space-y-4">
          <Card title={t("مواعيد مهمة", "Key deadlines")}>
            <ul className="space-y-2 text-sm">
              {deadlines.map((d: any, i: number) => (
                <li key={i} className="flex justify-between gap-2"><span>{t(d.title_ar, d.title_en)}</span><Badge tone={d.days <= 7 ? "red" : d.days <= 30 ? "amber" : "gray"}>{t(`بعد ${d.days} يوم`, `in ${d.days}d`)}</Badge></li>
              ))}
            </ul>
          </Card>
          <Card title={t("فعاليات قادمة", "Upcoming events")} action={<Link className="text-xs text-brand" href="/events">{t("الكل", "All")}</Link>}>
            <ul className="space-y-2 text-sm">
              {events.map((e: any) => <li key={e.id}><div>{t(e.title_ar, e.title_en)}</div><div className="text-xs text-muted"><When iso={e.starts_at} date /> · {e.location}</div></li>)}
            </ul>
          </Card>
          <Card title={t("نقاطك", "Your points")}>
            <div className="text-3xl font-bold text-brand">{s.points}</div>
            <Progress value={(s.points % 250) / 2.5} />
            <div className="mt-2 flex flex-wrap gap-1">{badges.map((b, i) => <Badge key={i} tone="dark">{b as string}</Badge>)}</div>
            <p className="mt-2 text-xs text-muted">{t("تكسب النقاط بمساعدة الزملاء وحضور الفعاليات والمشاركة في الأنشطة.", "Earn points by helping peers, attending events and joining activities.")}</p>
          </Card>
        </div>
      </div>
      <div className="mt-6 grid gap-3 grid-cols-2 md:grid-cols-4 stagger">
        <LinkCard href="/study" icon="book" title={t("اشرح لي الشرائح", "Explain my slides")} desc={t("ارفع ملف المحاضرة", "Upload a lecture")} />
        <LinkCard href="/schedule" icon="calendar" title={t("جدول بلا تعارض", "Clash-free timetable")} desc={t("للفصل القادم", "For next term")} />
        <LinkCard href="/scholarships" icon="money" title={t("منح تناسبك", "Scholarships for you")} desc={t("تحقق من أهليتك", "Check eligibility")} />
        <LinkCard href="/safety" icon="siren" title={t("زر الطوارئ", "SOS button")} desc={t("سلامتك أولًا", "Safety first")} />
      </div>
    </>
  );
}
