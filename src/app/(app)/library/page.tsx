import { When } from "@/components/when";
import { requireUser } from "@/lib/auth";
import { getT } from "@/lib/i18n";
import { q } from "@/lib/db";
import { getStudent } from "@/lib/academics";
import { recommendBooks } from "@/lib/services";
import { CAREER_PATHS } from "@/lib/careers-data";
import { PageHeader, Card, Badge } from "@/components/ui";
import { LibrarySearch, ResearchHelper, BookCard } from "./client";
import Link from "next/link";

export default async function Library() {
  const u = await requireUser(["student", "librarian"]);
  const { t } = await getT();
  const s = u.role === "student" ? await getStudent(u.id) : null;
  const recs = s ? await recommendBooks(u.id, CAREER_PATHS[s.career_goal || ""]?.skills || []) : [];
  const loans = s ? await q<any>("select l.*, b.title from loans l join books b on b.id=l.book_id where l.student_id=$1 and l.status in ('reserved','borrowed','waitlist') order by l.created_at desc", [u.id]) : [];
  const cats = await q<{ category: string }>("select distinct category from books order by category");
  return (
    <>
      <PageHeader tag={t("مصادر التعلّم", "Learning resources")} title={t("المكتبة الرقمية", "Digital library")} subtitle={t("اكتب ما تبحث عنه بلغتك الطبيعية، والذكاء الاصطناعي يحوّله لكلمات بحث ويقترح الأنسب لتخصصك.", "Describe what you need in plain language; AI turns it into search terms and suggests the best fit for your major.")}>
        {u.role !== "student" && <Link href="/library/admin" className="btn-dark">{t("إدارة المكتبة", "Library admin")}</Link>}
      </PageHeader>
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-4">
          <LibrarySearch categories={cats.map((c) => c.category)} student={u.role === "student"} />
          {recs.length > 0 && (
            <Card title={t("مقترح لمقرراتك وهدفك المهني", "For your courses & career goal")}>
              <div className="grid gap-3 sm:grid-cols-2">{recs.map((b) => <BookCard key={b.id} b={b} canReserve />)}</div>
            </Card>
          )}
        </div>
        <div className="space-y-4">
          {s && (
            <Card title={t("حجوزاتي وإعاراتي", "My loans")}>
              {loans.length === 0 ? <p className="text-sm text-muted">—</p> : (
                <ul className="space-y-2 text-sm">{loans.map((l) => <li key={l.id}><div>{l.title}</div><Badge tone={l.status === "waitlist" ? "amber" : "green"}>{l.status}</Badge> {l.due_at && <span className="text-xs text-muted">{t("حتى", "until")} <When iso={l.due_at} date /></span>}</li>)}</ul>
              )}
            </Card>
          )}
          {s && <ResearchHelper />}
          <Card title={t("ساعات المكتبة", "Library hours")}>
            <p className="text-sm">07:00 – 22:00 · {t("المبنى", "Building")} <Link className="text-brand" href="/map?b=A2">A2</Link></p>
          </Card>
        </div>
      </div>
    </>
  );
}
