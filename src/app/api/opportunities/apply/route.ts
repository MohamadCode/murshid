import { apiUser } from "@/lib/auth";
import { handle, json } from "@/lib/api";
import { q, one } from "@/lib/db";
import { getStudent } from "@/lib/academics";
import { viewStudent } from "@/lib/viewer";
import { matchOpportunity } from "@/lib/matching";
import { notify } from "@/lib/notify";

export const POST = handle(async (req: Request) => {
  const u = await apiUser(["student"]);
  const { opportunity_id } = await req.json();
  const o = await one<any>("select *, min_gpa::float as min_gpa from opportunities where id=$1", [opportunity_id]);
  if (!o) return json({ error: "not found" }, 404);
  const s = await viewStudent(u);
  const m = matchOpportunity(s, o);
  const dup = await one("select 1 from applications where opportunity_id=$1 and student_id=$2", [o.id, u.id]);
  if (!dup) {
    await q("insert into applications (opportunity_id, student_id, match) values ($1,$2,$3)", [o.id, u.id, m.score]);
    if (["course", "competition", "hackathon", "workshop", "volunteer"].includes(o.kind)) await q("update students set points = points + 10 where user_id=$1", [u.id]);
    if (o.company_id) await notify(o.company_id, `متقدم جديد (${m.score}%): ${u.name_ar}`, o.title, "/partners");
  }
  return json({ ok: true, match: m.score });
});
