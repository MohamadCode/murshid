import { When } from "@/components/when";
import { requireUser } from "@/lib/auth";
import { getT } from "@/lib/i18n";
import { q } from "@/lib/db";
import { getStudent } from "@/lib/academics";
import { viewStudent } from "@/lib/viewer";
import { PageHeader, Card, Badge } from "@/components/ui";
import { Rsvp } from "./rsvp";
import Link from "next/link";

export default async function Events() {
  const u = await requireUser(["student"]);
  const { t, lang } = await getT();
  const s = await viewStudent(u);
  const events = await q<any>("select e.*, exists(select 1 from event_rsvps r where r.event_id=e.id and r.student_id=$1) as going, (select count(*)::int from event_rsvps r where r.event_id=e.id) as n from events e where starts_at >= now() order by starts_at", [u.id]);
  const interests = new Set(s.interests);
  const scored = events.map((e) => ({ ...e, fit: e.tags.filter((x: string) => interests.has(x)).length })).sort((a, b) => b.fit - a.fit);
  const hours = await q<any>("select coalesce(sum(e.volunteer_hours),0)::int as h from event_rsvps r join events e on e.id=r.event_id where r.student_id=$1", [u.id]);
  return (
    <>
      <PageHeader tag={t("أفكار إضافية", "Extra ideas")} title={t("الأندية والفعاليات", "Clubs & events")} subtitle={t("فعاليات مقترحة حسب اهتماماتك؛ حضورك يضيف نقاطًا وساعات تطوع تظهر تلقائيًا في سيرتك الذاتية.", "Events matched to your interests; attending adds points and volunteer hours to your CV automatically.")}>
        <Badge tone="brand"> {hours[0].h} {t("ساعة تطوع", "volunteer hours")}</Badge>
      </PageHeader>
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {scored.map((e) => (
          <Card key={e.id}>
            <div className="flex justify-between gap-2"><Badge tone="blue">{e.club}</Badge>{e.fit > 0 && <Badge tone="brand">{t("يناسب اهتماماتك", "Matches you")}</Badge>}</div>
            <h3 className="mt-2 font-bold">{lang === "ar" ? e.title_ar : e.title_en}</h3>
            <div className="text-xs text-muted"> <When iso={e.starts_at} /> ·  <Link className="text-brand" href={`/map?b=${String(e.location).split("-")[0]}`}>{e.location}</Link></div>
            <div className="mt-2 flex flex-wrap gap-1">{e.tags.map((x: string) => <Badge key={x}>{x}</Badge>)}{e.volunteer_hours > 0 && <Badge tone="green">+{e.volunteer_hours} {t("ساعات تطوع", "vol. hrs")}</Badge>}</div>
            <div className="mt-3 flex items-center justify-between"><span className="text-xs text-muted">{e.n} {t("مسجل", "going")}</span><Rsvp id={e.id} going={e.going} /></div>
          </Card>
        ))}
      </div>
    </>
  );
}
