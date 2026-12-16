import { apiUser } from "@/lib/auth";
import { handle, json } from "@/lib/api";
import { q, one } from "@/lib/db";
import { notify, notifyRole } from "@/lib/notify";

export const POST = handle(async (req: Request) => {
  const u = await apiUser(["student"]);
  const { kind, details, profile } = await req.json();
  if (profile) {
    await q("update students set accessibility=$1 where user_id=$2", [JSON.stringify(profile), u.id]);
    return json({ ok: true });
  }
  await q("insert into accommodation_requests (student_id, kind, details) values ($1,$2,$3)", [u.id, kind, String(details || "").slice(0, 2000)]);
  await notifyRole("disability", `طلب تسهيلات: ${kind}`, u.name_ar, "/accessibility/admin");
  return json({ ok: true });
});

export const PATCH = handle(async (req: Request) => {
  await apiUser(["disability"]);
  const { id, status, response } = await req.json();
  await q("update accommodation_requests set status=$1, response=$2 where id=$3", [status, response || null, id]);
  const r = await one<any>("select student_id, kind from accommodation_requests where id=$1", [id]);
  if (r) await notify(r.student_id, `تحديث طلب التسهيلات (${r.kind}): ${status === "approved" ? "تمت الموافقة" : status}`, response || "", "/accessibility");
  return json({ ok: true });
});
