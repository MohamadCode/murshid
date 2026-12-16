import { apiUser } from "@/lib/auth";
import { handle, json } from "@/lib/api";
import { q } from "@/lib/db";
import { notifyRole } from "@/lib/notify";
import { detectCrisis } from "@/lib/services";

export const POST = handle(async (req: Request) => {
  const u = await apiUser(["student"]);
  const { message, anonymous, appointment, kind } = await req.json();
  const crisis = detectCrisis(String(message || ""));
  const level = crisis ? 3 : 2;
  await q("insert into wellbeing_alerts (student_id, level, source, reason, shared, anonymous) values ($1,$2,'self',$3,true,$4)", [u.id, level, String(message || "طلب دعم").slice(0, 1000), !!anonymous]);
  if (appointment && !anonymous) {
    const when = new Date(Date.now() + 864e5 * (crisis ? 0 : 1));
    when.setHours(crisis ? new Date().getHours() + 1 : 10, 0, 0, 0);
    await q(
      `insert into appointments (student_id, staff_id, kind, starts_at, status, notes)
       values ($1, (select id from users where role='counselor' and email like $2 limit 1), $3, $4, 'requested', $5)`,
      [u.id, kind === "health" ? "clinic%" : "counselor%", kind === "health" ? "health" : "counseling", when.toISOString(), String(message || "").slice(0, 500)]
    );
  }
  await notifyRole("counselor", crisis ? " طلب دعم عاجل" : anonymous ? "طلب دعم مجهول الهوية" : "طلب دعم جديد", "", "/health");
  return json({ ok: true, crisis });
});
