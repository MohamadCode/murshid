import { apiUser } from "@/lib/auth";
import { handle, json } from "@/lib/api";
import { q, one } from "@/lib/db";

export const GET = handle(async () => {
  const u = await apiUser(["student"]);
  const r = await one<{ data: any }>("select data from cvs where student_id=$1", [u.id]);
  return json(r?.data || null);
});

export const POST = handle(async (req: Request) => {
  const u = await apiUser(["student"]);
  const data = await req.json();
  await q(
    "insert into cvs (student_id, data, updated_at) values ($1,$2,now()) on conflict (student_id) do update set data=excluded.data, updated_at=now()",
    [u.id, JSON.stringify(data)]
  );
  return json({ ok: true });
});
