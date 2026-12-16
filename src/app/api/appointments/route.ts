import { apiUser } from "@/lib/auth";
import { handle, json } from "@/lib/api";
import { q, one } from "@/lib/db";
import { notify } from "@/lib/notify";

export const POST = handle(async (req: Request) => {
  const u = await apiUser(["student"]);
  const { kind = "advising", note = "" } = await req.json();
  const st = await one<{ advisor_id: number }>("select advisor_id from students where user_id=$1", [u.id]);
  const when = new Date(Date.now() + 2 * 864e5);
  when.setHours(11, 0, 0, 0);
  await q("insert into appointments (student_id, staff_id, kind, starts_at, notes) values ($1,$2,$3,$4,$5)", [u.id, kind === "advising" ? st?.advisor_id : null, kind, when.toISOString(), note]);
  if (kind === "advising" && st?.advisor_id) await notify(st.advisor_id, `طلب موعد إرشاد من ${u.name_ar}`, note, "/advisor");
  return json({ ok: true, starts_at: when });
});

export const PATCH = handle(async (req: Request) => {
  const u = await apiUser(["advisor", "counselor"]);
  const { id, status } = await req.json();
  await q("update appointments set status=$1 where id=$2 and (staff_id=$3 or $4)", [status, id, u.id, u.role === "admin"]);
  const a = await one<any>("select student_id, starts_at from appointments where id=$1", [id]);
  if (a) await notify(a.student_id, `تحديث موعد الإرشاد: ${status === "confirmed" ? "مؤكد" : status}`, new Date(a.starts_at).toLocaleString("ar-SA"), "/advising");
  return json({ ok: true });
});
