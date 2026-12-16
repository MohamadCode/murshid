import { apiUser } from "@/lib/auth";
import { handle, json } from "@/lib/api";
import { q, one } from "@/lib/db";
import { notify, notifyRole } from "@/lib/notify";

export const POST = handle(async (req: Request) => {
  const u = await apiUser(["student"]);
  const { scholarship_id, kind = "regular", details = "" } = await req.json();
  if (kind === "emergency") {
    await q("insert into scholarship_apps (scholarship_id, student_id, kind, details) values (null,$1,'emergency',$2)", [u.id, String(details).slice(0, 2000)]);
    await notifyRole("admin", "طلب إعانة طارئة جديد", u.name_ar, "/admin");
    await notify(u.id, "وصل طلب الإعانة الطارئة", "ستتواصل معك عمادة شؤون الطلاب خلال يومي عمل", "/scholarships");
    return json({ ok: true });
  }
  const dup = await one("select 1 from scholarship_apps where scholarship_id=$1 and student_id=$2", [scholarship_id, u.id]);
  if (!dup) await q("insert into scholarship_apps (scholarship_id, student_id, details) values ($1,$2,$3)", [scholarship_id, u.id, details]);
  await notify(u.id, "تم تقديم طلب المنحة", "تابع حالته من صفحة المنح", "/scholarships");
  return json({ ok: true });
});
