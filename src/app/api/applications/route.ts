import { apiUser } from "@/lib/auth";
import { handle, json } from "@/lib/api";
import { q, one } from "@/lib/db";
import { notify } from "@/lib/notify";

export const PATCH = handle(async (req: Request) => {
  const u = await apiUser(["company"]);
  const { id, status } = await req.json();
  const a = await one<any>("select a.*, o.title, o.company_id from applications a join opportunities o on o.id=a.opportunity_id where a.id=$1", [id]);
  if (!a || (a.company_id !== u.id && u.role !== "admin")) return json({ error: "forbidden" }, 403);
  await q("update applications set status=$1 where id=$2", [status, id]);
  const label: Record<string, string> = { shortlisted: "تمت إضافتك للقائمة المختصرة", interview: "دعوة لمقابلة", accepted: " تم قبولك", rejected: "لم يتم اختيارك هذه المرة" };
  await notify(a.student_id, `${label[status] || status}: ${a.title}`, u.name_ar, "/internships");
  return json({ ok: true });
});
