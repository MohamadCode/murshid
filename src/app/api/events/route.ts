import { apiUser } from "@/lib/auth";
import { handle, json } from "@/lib/api";
import { q, one } from "@/lib/db";

export const POST = handle(async (req: Request) => {
  const u = await apiUser(["student"]);
  const { event_id } = await req.json();
  const exists = await one("select 1 from event_rsvps where event_id=$1 and student_id=$2", [event_id, u.id]);
  if (exists) {
    await q("delete from event_rsvps where event_id=$1 and student_id=$2", [event_id, u.id]);
    return json({ going: false });
  }
  await q("insert into event_rsvps (event_id, student_id) values ($1,$2)", [event_id, u.id]);
  await q("update students set points = points + 10 where user_id=$1", [u.id]);
  return json({ going: true });
});
