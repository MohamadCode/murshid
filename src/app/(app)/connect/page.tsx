import { requireUser } from "@/lib/auth";
import { getT } from "@/lib/i18n";
import { q, one } from "@/lib/db";
import { getStudent, getTranscript } from "@/lib/academics";
import { viewStudent } from "@/lib/viewer";
import { studyPartners, tutorsFor, roommates } from "@/lib/matching";
import { PageHeader, Card, Badge } from "@/components/ui";
import { CoursePicker, PartnerList, TutorButton, RoommatePrefs, JoinGroup } from "./client";

export default async function Connect({ searchParams }: { searchParams: Promise<{ course?: string }> }) {
  const u = await requireUser(["student"]);
  const { t, lang } = await getT();
  const sp = await searchParams;
  const s = await viewStudent(u);
  const tr = await getTranscript(u.id);
  const current = tr.filter((x) => x.status === "in_progress").map((x) => x.course_code);
  const weak = [...new Set(tr.filter((x) => x.status === "failed" || (x.points != null && x.points < 2.5 && x.status === "completed")).map((x) => x.course_code))];
  const course = sp.course || current[0];
  const [partners, tutorLists, mates, groups, openGroups, rm] = await Promise.all([
    course ? studyPartners(s, course) : [],
    Promise.all([...new Set([...weak.filter((w) => current.includes(w) || true)])].slice(0, 3).map(async (c) => ({ c, list: await tutorsFor(c, u.id) }))),
    roommates(s as any),
    q<any>("select * from study_groups where $1 = any(members) order by created_at desc", [u.id]),
    q<any>("select g.*, cardinality(g.members) as n from study_groups g where g.course_code = any($1) and not ($2 = any(g.members)) limit 5", [current, u.id]),
    one<any>("select seeking_roommate, roommate from students where user_id=$1", [u.id]),
  ]);
  const nm = (x: any) => (lang === "ar" ? x.name_ar : x.name_en);
  return (
    <>
      <PageHeader tag={t("الرحلة الأكاديمية", "Academic journey")} title={t("زملاء الدراسة والمذاكرة", "Study peers")} subtitle={t("مجموعات مذاكرة متوافقة، مدرّسون أقران للمواد الصعبة، وزملاء سكن متوافقون — المشاركة اختيارية والتواصل داخل المنصة.", "Compatible study groups, peer tutors and roommate matching — opt-in and in-platform messaging.")} />
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2" title={t("زملاء مذاكرة متوافقون", "Compatible study partners")} action={<CoursePicker courses={current} value={course} />}>
          <PartnerList course={course} partners={partners.slice(0, 8).map((p) => ({ id: p.id, name: nm(p), score: p.score, common: p.common, style: p.study_style, level: p.level }))} />
        </Card>
        <div className="space-y-4">
          <Card title={t("مجموعاتي", "My groups")}>
            {groups.length === 0 ? <p className="text-sm text-muted">—</p> : <ul className="space-y-2 text-sm">{groups.map((g) => <li key={g.id}><b>{g.course_code}</b> · {g.slot} ·  {g.room}<div className="text-xs text-muted">{g.members.length} {t("أعضاء", "members")}</div></li>)}</ul>}
            {openGroups.length > 0 && <><h3 className="mt-3 text-xs font-bold text-muted">{t("مجموعات مفتوحة", "Open groups")}</h3><ul className="text-sm space-y-1">{openGroups.map((g) => <li key={g.id} className="flex justify-between"><span>{g.course_code} · {g.n} </span><JoinGroup id={g.id} /></li>)}</ul></>}
          </Card>
          <Card title={t("مدرّسون أقران للمواد الصعبة عليك", "Peer tutors for your tough courses")}>
            {tutorLists.every((x) => !x.list.length) ? <p className="text-sm text-muted">—</p> : tutorLists.map(({ c, list }) => list.length > 0 && (
              <div key={c} className="mb-2"><div className="text-xs font-bold">{c}</div>
                <ul className="text-sm">{list.map((x: any) => <li key={x.id} className="flex items-center justify-between py-0.5"><span>{nm(x)} <Badge tone="green">{x.grade}</Badge></span><TutorButton to={x.id} course={c} /></li>)}</ul>
              </div>
            ))}
            <p className="text-[11px] text-muted mt-2">{t("المدرّس القرين يكسب نقاطًا وساعات تطوع.", "Tutors earn points and volunteer hours.")}</p>
          </Card>
        </div>
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <RoommatePrefs seeking={!!rm?.seeking_roommate} prefs={rm?.roommate || {}} />
        <Card className="lg:col-span-2" title={t("زملاء سكن متوافقون", "Compatible roommates")}>
          {!rm?.seeking_roommate ? <p className="text-sm text-muted">{t("فعّل «أبحث عن زميل سكن» لرؤية المطابقات.", "Turn on 'looking for a roommate' to see matches.")}</p> : (
            <div className="grid gap-2 sm:grid-cols-2">
              {mates.map((m) => (
                <div key={m.id} className="rounded-xl border border-line p-3 text-sm">
                  <div className="flex justify-between"><b>{nm(m)}</b><Badge tone={m.score >= 70 ? "green" : "amber"}>{m.score}%</Badge></div>
                  <div className="text-xs text-muted">{m.major_code} · L{m.level}</div>
                  <div className="text-xs mt-1">{m.reasons.join(" · ")}</div>
                  <TutorButton to={m.id} label={t("راسل", "Message")} />
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </>
  );
}
