import { apiUser } from "@/lib/auth";
import { handle, json } from "@/lib/api";
import { q, one } from "@/lib/db";
import { notify } from "@/lib/notify";

export const PATCH = handle(async (req: Request) => {
  const u = await apiUser(["counselor"]);
  const b = await req.json();
  if (b.type === "alert") {
    await q("update wellbeing_alerts set status=$1, notes=coalesce($2, notes) where id=$3", [b.status, b.notes ?? null, b.id]);
    if (b.status === "contacted") {
      const a = await one<any>("select student_id, anonymous from wellbeing_alerts where id=$1", [b.id]);
      if (a && !a.anonymous) await notify(a.student_id, "مركز الإرشاد النفسي يود التواصل معك ", "تفقّد مواعيدك في صفحة العافية", "/wellbeing");
    }
  } else if (b.type === "appointment") {
    await q("update appointments set status=$1, staff_id=coalesce(staff_id,$2), starts_at=coalesce($3::timestamptz, starts_at) where id=$4", [b.status, u.id, b.starts_at || null, b.id]);
    const a = await one<any>("select student_id, starts_at from appointments where id=$1", [b.id]);
    if (a) await notify(a.student_id, b.status === "confirmed" ? "تم تأكيد موعدك" : `تحديث الموعد: ${b.status}`, new Date(a.starts_at).toLocaleString("ar-SA"), "/wellbeing");
  }
  return json({ ok: true });
});
