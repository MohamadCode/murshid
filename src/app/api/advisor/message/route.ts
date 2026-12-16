import { apiUser } from "@/lib/auth";
import { handle, json } from "@/lib/api";
import { q } from "@/lib/db";
import { notify } from "@/lib/notify";

export const POST = handle(async (req: Request) => {
  const u = await apiUser(["advisor"]);
  const { student_id, body } = await req.json();
  await q("insert into messages (from_id, to_id, body) values ($1,$2,$3)", [u.id, student_id, String(body).slice(0, 2000)]);
  await notify(student_id, `رسالة من مرشدك ${u.name_ar}`, String(body).slice(0, 200), "/notifications");
  return json({ ok: true });
});
