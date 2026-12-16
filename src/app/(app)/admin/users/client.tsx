"use client";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useT } from "@/components/providers";
import { Card, Badge } from "@/components/ui";
import { post } from "@/components/auth-ui";

type RoleOpt = { id: string; label: string };
type U = { id: number; email: string; name: string; roles: string[]; status: string };

async function patch(url: string, body: unknown) {
  const r = await fetch(url, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const d = await r.json().catch(() => ({}));
  return r.ok ? { ok: true as const } : { ok: false as const, error: d?.error || `خطأ ${r.status}` };
}

export function UsersClient({ users, roleOptions }: { users: U[]; roleOptions: RoleOpt[] }) {
  const t = useT();
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [f, setF] = useState({ email: "", name_ar: "", name_en: "", phone: "", roles: [] as string[] });

  const list = useMemo(() => {
    const s = search.trim().toLowerCase();
    return s ? users.filter((u) => (u.name + u.email).toLowerCase().includes(s)) : users;
  }, [users, search]);

  const toggleRole = (r: string) =>
    setF((v) => ({ ...v, roles: v.roles.includes(r) ? v.roles.filter((x) => x !== r) : [...v.roles, r] }));

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true); setErr(""); setMsg("");
    const r = await post("/api/admin/users", f);
    setBusy(false);
    if (!r.ok) return setErr(r.error);
    setMsg(
      t("أُنشئ الحساب وأُرسلت دعوة التفعيل بالبريد.", "Account created; an activation code was emailed.") +
        (r.data.devCode ? ` (${t("رمز التطوير", "dev code")}: ${r.data.devCode})` : "")
    );
    setF({ email: "", name_ar: "", name_en: "", phone: "", roles: [] });
    setOpen(false);
    router.refresh();
  };

  const setRoles = async (u: U, roles: string[]) => {
    if (!roles.length) return;
    const r = await patch("/api/admin/users", { id: u.id, roles });
    if (!r.ok) return setErr(r.error);
    router.refresh();
  };

  const setStatus = async (u: U, status: string) => {
    const r = await patch("/api/admin/users", { id: u.id, status });
    if (!r.ok) return setErr(r.error);
    router.refresh();
  };

  return (
    <Card title={t("الموظفون والصلاحيات", "Staff and roles")}>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <input
          className="input flex-1 min-w-[180px]" value={search} onChange={(e) => setSearch(e.target.value)}
          placeholder={t("ابحث بالاسم أو البريد…", "Search name or email…")} aria-label={t("بحث", "Search")}
        />
        <button onClick={() => setOpen((v) => !v)} className="btn-primary">
          {open ? t("إلغاء", "Cancel") : t("+ إضافة مستخدم", "+ Add user")}
        </button>
      </div>

      {msg && <div className="mb-3 rounded-xl bg-green-50 p-2 text-sm text-green-800">{msg}</div>}
      {err && <div role="alert" className="mb-3 rounded-xl bg-red-50 p-2 text-sm text-red-700">{err}</div>}

      {open && (
        <form onSubmit={create} className="mb-4 space-y-3 rounded-xl border border-line bg-paper p-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <input className="input" dir="ltr" type="email" placeholder={t("البريد", "Email")} value={f.email}
              onChange={(e) => setF({ ...f, email: e.target.value })} aria-label={t("البريد", "Email")} />
            <input className="input" dir="ltr" inputMode="tel" placeholder={t("الجوال (اختياري)", "Mobile (optional)")} value={f.phone}
              onChange={(e) => setF({ ...f, phone: e.target.value })} aria-label={t("الجوال", "Mobile")} />
            <input className="input" placeholder={t("الاسم بالعربية", "Name (Arabic)")} value={f.name_ar}
              onChange={(e) => setF({ ...f, name_ar: e.target.value })} aria-label={t("الاسم بالعربية", "Name Arabic")} />
            <input className="input" dir="ltr" placeholder={t("الاسم بالإنجليزية", "Name (English)")} value={f.name_en}
              onChange={(e) => setF({ ...f, name_en: e.target.value })} aria-label={t("الاسم بالإنجليزية", "Name English")} />
          </div>
          <div>
            <div className="label">{t("الأدوار (يمكن اختيار أكثر من دور)", "Roles (more than one allowed)")}</div>
            <div className="flex flex-wrap gap-2">
              {roleOptions.map((r) => (
                <button key={r.id} type="button" onClick={() => toggleRole(r.id)} aria-pressed={f.roles.includes(r.id)}
                  className={`rounded-lg border px-2.5 py-1 text-xs ${f.roles.includes(r.id) ? "border-brand bg-surface text-brand" : "border-line"}`}>
                  {r.label}
                </button>
              ))}
            </div>
            <p className="mt-1 text-xs text-muted">{t("الدور الأول يحدّد الصفحة الرئيسية لهذا المستخدم.", "The first role decides their landing page.")}</p>
          </div>
          <button disabled={busy} className="btn-primary">{busy ? "…" : t("إنشاء وإرسال دعوة", "Create and invite")}</button>
        </form>
      )}

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr>
              <th>{t("الاسم", "Name")}</th>
              <th>{t("الأدوار", "Roles")}</th>
              <th>{t("الحالة", "Status")}</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {list.map((u) => (
              <tr key={u.id}>
                <td>
                  <div className="font-bold">{u.name}</div>
                  <div className="text-xs text-muted" dir="ltr">{u.email}</div>
                </td>
                <td>
                  <div className="flex flex-wrap gap-1">
                    {roleOptions.map((r) => {
                      const on = u.roles.includes(r.id);
                      return (
                        <button key={r.id}
                          onClick={() => setRoles(u, on ? u.roles.filter((x) => x !== r.id) : [...u.roles, r.id])}
                          aria-pressed={on}
                          className={`rounded px-1.5 py-0.5 text-[11px] ${on ? "bg-brand text-on-fill" : "bg-gray-100 text-muted"}`}>
                          {r.label}
                        </button>
                      );
                    })}
                  </div>
                </td>
                <td><Badge tone={u.status === "active" ? "green" : "red"}>{u.status === "active" ? t("نشط", "Active") : t("موقوف", "Suspended")}</Badge></td>
                <td>
                  <button onClick={() => setStatus(u, u.status === "active" ? "suspended" : "active")} className="text-xs text-brand">
                    {u.status === "active" ? t("إيقاف", "Suspend") : t("تفعيل", "Activate")}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

type O = { id: number; name: string; email: string; size: string; city: string; cr: string; contact: string; phone: string; status: string };

export function OrgQueue({ orgs }: { orgs: O[] }) {
  const t = useT();
  const router = useRouter();
  const [err, setErr] = useState("");
  const decide = async (id: number, decision: string) => {
    const r = await patch("/api/admin/orgs", { id, decision });
    if (!r.ok) return setErr(r.error);
    router.refresh();
  };
  const SIZE: Record<string, string> = { micro: "متناهية الصغر", small: "صغيرة", medium: "متوسطة", large: "كبيرة" };
  return (
    <>
      {err && <div role="alert" className="mb-2 text-sm text-red-600">{err}</div>}
      <ul className="space-y-3 text-sm">
        {orgs.map((o) => (
          <li key={o.id} className="rounded-xl border border-line p-2">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="font-bold">{o.name}</div>
                <div className="text-xs text-muted" dir="ltr">{o.email}</div>
                <div className="mt-1 text-xs text-muted">
                  {SIZE[o.size] || o.size}{o.city ? ` · ${o.city}` : ""}{o.cr ? ` · ${t("سجل", "CR")} ${o.cr}` : ""}
                </div>
                <div className="text-xs text-muted">{o.contact} · <span dir="ltr">{o.phone}</span></div>
              </div>
              <Badge tone={o.status === "approved" ? "green" : o.status === "rejected" ? "red" : "amber"}>
                {o.status === "approved" ? t("معتمدة", "Approved") : o.status === "rejected" ? t("مرفوضة", "Rejected") : t("قيد المراجعة", "Pending")}
              </Badge>
            </div>
            {o.status === "pending" && (
              <div className="mt-2 flex gap-2">
                <button onClick={() => decide(o.id, "approved")} className="btn-primary !py-1 !px-3 text-xs">{t("اعتماد", "Approve")}</button>
                <button onClick={() => decide(o.id, "rejected")} className="btn-ghost !py-1 !px-3 text-xs text-red-600">{t("رفض", "Reject")}</button>
              </div>
            )}
          </li>
        ))}
      </ul>
    </>
  );
}
