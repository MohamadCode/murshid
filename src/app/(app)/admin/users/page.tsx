import { requireUser, ROLE_LABELS, type Role } from "@/lib/auth";
import { getT } from "@/lib/i18n";
import { q } from "@/lib/db";
import { PageHeader, Card, Badge } from "@/components/ui";
import { When } from "@/components/when";
import { UsersClient, OrgQueue } from "./client";

export const dynamic = "force-dynamic";

const STAFF_ROLES: Role[] = ["faculty", "advisor", "counselor", "doctor", "dentist", "librarian", "security", "disability", "admin"];

export default async function AdminUsers() {
  await requireUser(["admin"]);
  const { t, lang } = await getT();

  const users = await q<any>(
    `select u.id, u.email, u.name_ar, u.name_en, u.role, coalesce(u.status,'active') as status,
            u.phone, u.last_login_at, u.created_at,
            coalesce((select array_agg(r.role) from user_roles r where r.user_id = u.id), '{}') as extra_roles
       from users u
      where u.role <> 'student'
      order by u.id desc limit 200`
  );
  const orgs = await q<any>(
    `select o.*, u.email from organizations o join users u on u.id = o.user_id
      order by case when o.status='pending' then 0 else 1 end, o.id desc limit 100`
  );
  const counts = await q<{ role: string; n: number }>(
    "select role, count(*)::int as n from users group by role order by n desc"
  );

  return (
    <>
      <PageHeader
        tag={t("إدارة النظام", "Administration")}
        title={t("المستخدمون والصلاحيات", "Users and roles")}
        subtitle={t("الطلاب يسجّلون أنفسهم ببريدهم الجامعي. أما الموظفون فيضيفهم المسؤول هنا، ويمكن منح الشخص أكثر من دور (معلم ومرشد أكاديمي معًا).", "Students self-register. Staff are added here and may hold more than one role."
        )}
      />

      <div className="mb-4 flex flex-wrap gap-2">
        {counts.map((c) => (
          <Badge key={c.role} tone="gray">
            {ROLE_LABELS[c.role as Role] ? t(ROLE_LABELS[c.role as Role][0], ROLE_LABELS[c.role as Role][1]) : c.role}: {c.n}
          </Badge>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-4">
          <UsersClient
            users={users.map((u) => ({
              id: u.id,
              email: u.email,
              name: lang === "ar" ? u.name_ar : u.name_en,
              roles: Array.from(new Set([u.role, ...(u.extra_roles || [])])) as Role[],
              status: u.status,
            }))}
            roleOptions={STAFF_ROLES.map((r) => ({ id: r, label: t(ROLE_LABELS[r][0], ROLE_LABELS[r][1]) }))}
          />
        </div>

        <div className="space-y-4">
          <Card title={t("طلبات المنشآت", "Employer applications")}>
            {orgs.length === 0 ? (
              <p className="text-sm text-muted">—</p>
            ) : (
              <OrgQueue
                orgs={orgs.map((o) => ({
                  id: o.id, name: o.name, email: o.email, size: o.size_class, city: o.city,
                  cr: o.cr_number, contact: o.contact_name, phone: o.contact_phone, status: o.status,
                }))}
              />
            )}
          </Card>

          <Card title={t("آخر دخول", "Recent sign-ins")}>
            <ul className="space-y-1 text-sm">
              {users
                .filter((u) => u.last_login_at)
                .sort((a, b) => +new Date(b.last_login_at) - +new Date(a.last_login_at))
                .slice(0, 6)
                .map((u) => (
                  <li key={u.id} className="flex justify-between gap-2">
                    <span>{lang === "ar" ? u.name_ar : u.name_en}</span>
                    <span className="text-xs text-muted"><When iso={u.last_login_at} /></span>
                  </li>
                ))}
            </ul>
          </Card>
        </div>
      </div>
    </>
  );
}
