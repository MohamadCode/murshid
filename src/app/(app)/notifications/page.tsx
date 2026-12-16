import { When } from "@/components/when";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { getT } from "@/lib/i18n";
import { q } from "@/lib/db";
import { PageHeader, Card, Empty } from "@/components/ui";
import { MarkRead } from "./mark";

export default async function Notifications() {
  const u = await requireUser();
  const { t } = await getT();
  const list = await q<any>("select * from notifications where user_id=$1 order by created_at desc limit 60", [u.id]);
  const msgs = await q<any>("select m.*, us.name_ar, us.name_en from messages m join users us on us.id=m.from_id where m.to_id=$1 order by m.created_at desc limit 20", [u.id]);
  return (
    <>
      <PageHeader title={t("الإشعارات", "Notifications")}><MarkRead /></PageHeader>
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          {list.length === 0 ? <Empty>{t("لا إشعارات", "No notifications")}</Empty> : (
            <ul className="divide-y divide-line">
              {list.map((n) => (
                <li key={n.id} className={`py-3 ${n.read ? "" : "font-semibold"}`}>
                  <Link href={n.link || "#"} className="flex items-start gap-3 hover:text-brand">
                    <span className={`mt-2 h-2 w-2 shrink-0 rounded-full ${n.read ? "bg-gray-300" : "bg-brand"}`} />
                    <div className="flex-1"><div>{n.title}</div>{n.body && <div className="text-sm font-normal text-muted">{n.body}</div>}</div>
                    <span className="text-xs font-normal text-muted whitespace-nowrap"><When iso={n.created_at} /></span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card title={t("الرسائل", "Messages")}>
          {msgs.length === 0 ? <p className="text-sm text-muted">—</p> : <ul className="space-y-2 text-sm">{msgs.map((m) => <li key={m.id} className="rounded-lg bg-paper p-2"><b>{t(m.name_ar, m.name_en)}</b><div>{m.body}</div><div className="text-[10px] text-muted"><When iso={m.created_at} /></div></li>)}</ul>}
        </Card>
      </div>
    </>
  );
}
