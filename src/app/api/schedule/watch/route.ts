import { apiUser } from "@/lib/auth";
import { handle, json } from "@/lib/api";
import { q } from "@/lib/db";
import { notify } from "@/lib/notify";

export const POST = handle(async (req: Request) => {
  const u = await apiUser(["student"]);
  const { section_ids } = await req.json();
  for (const id of section_ids || []) await q("insert into seat_watches (student_id, section_id) values ($1,$2)", [u.id, id]);
  await notify(u.id, "تم تفعيل تنبيه توفر مقعد", "سنرسل لك إشعارًا فور توفر مقعد", "/schedule");
  return json({ ok: true });
});
