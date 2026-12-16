import { requireUser } from "@/lib/auth";
import { getT } from "@/lib/i18n";
import { q } from "@/lib/db";
import { PageHeader, Card, Badge } from "@/components/ui";
import { When } from "@/components/when";
import { AUDIT_LABELS } from "@/lib/audit";

export const dynamic = "force-dynamic";

export default async function AuditPage({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  await requireUser(["admin"]);
  const { t } = await getT();
  const sp = await searchParams;
  const action = (sp.action || "").trim();
  const who = (sp.q || "").trim();

  const where: string[] = [];
  const args: unknown[] = [];
  if (action) { args.push(action); where.push(`action = $${args.length}`); }
  if (who) { args.push(`%${who.toLowerCase()}%`); where.push(`(lower(coalesce(actor_email,'')) like $${args.length} or entity_id = '${who.replace(/'/g, "")}')`); }
  const clause = where.length ? `where ${where.join(" and ")}` : "";

  const rows = await q<any>(
    `select * from audit_log ${clause} order by id desc limit 200`, args
  );
  const kinds = await q<{ action: string; n: number }>(
    "select action, count(*)::int as n from audit_log group by action order by n desc limit 20"
  );
  const total = await q<{ n: number }>("select count(*)::int as n from audit_log");

  const label = (a: string) => (AUDIT_LABELS[a] ? t(AUDIT_LABELS[a][0], AUDIT_LABELS[a][1]) : a);

  return (
    <>
      <PageHeader
        tag={t("إدارة النظام", "Administration")}
        title={t("سجل التدقيق", "Audit log")}
        subtitle={t("كل عملية حساسة مسجّلة: من قام بها، ومتى، ومن أي عنوان. محتوى جلسات الإرشاد النفسي لا يُسجَّل — يُسجَّل وقوع الجلسة فقط.", "Every sensitive action is recorded. Counselling content is never logged — only that a session happened."
        )}
      />

      <div className="grid gap-4 lg:grid-cols-4">
        <Card title={t("تصفية", "Filter")}>
          <form className="space-y-2 text-sm" method="get">
            <input className="input" name="q" defaultValue={who} placeholder={t("بريد المستخدم…", "User email…")} aria-label={t("بحث", "Search")} />
            <select className="input" name="action" defaultValue={action} aria-label={t("نوع العملية", "Action")}>
              <option value="">{t("كل العمليات", "All actions")}</option>
              {kinds.map((k) => (
                <option key={k.action} value={k.action}>{label(k.action)} ({k.n})</option>
              ))}
            </select>
            <button className="btn-primary w-full">{t("تطبيق", "Apply")}</button>
            <a href="/admin/audit" className="btn-ghost block text-center">{t("إعادة تعيين", "Reset")}</a>
          </form>
          <p className="mt-3 text-xs text-muted">
            {t("إجمالي السجلات", "Total records")}: <b>{total[0]?.n ?? 0}</b>
          </p>
        </Card>

        <div className="lg:col-span-3">
          <Card title={t(`آخر ${rows.length} عملية`, `Last ${rows.length} events`)}>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr>
                    <th>{t("الوقت", "When")}</th>
                    <th>{t("العملية", "Action")}</th>
                    <th>{t("المستخدم", "Actor")}</th>
                    <th>{t("الهدف", "Target")}</th>
                    <th>IP</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.id}>
                      <td className="whitespace-nowrap text-xs text-muted"><When iso={r.created_at} /></td>
                      <td>
                        <Badge tone={r.action.includes("failed") ? "red" : r.action.startsWith("admin.") ? "amber" : "gray"}>
                          {label(r.action)}
                        </Badge>
                      </td>
                      <td className="text-xs" dir="ltr">{r.actor_email || "—"}</td>
                      <td className="text-xs text-muted">{r.entity ? `${r.entity}#${r.entity_id ?? ""}` : "—"}</td>
                      <td className="text-xs text-muted" dir="ltr">{r.ip || "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}
