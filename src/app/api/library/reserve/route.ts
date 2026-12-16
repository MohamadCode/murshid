import { apiUser } from "@/lib/auth";
import { handle, json } from "@/lib/api";
import { q, one } from "@/lib/db";
import { notify } from "@/lib/notify";

export const POST = handle(async (req: Request) => {
  const u = await apiUser(["student"]);
  const { book_id } = await req.json();
  const b = await one<any>("select * from books where id=$1", [book_id]);
  if (!b) return json({ error: "not found" }, 404);
  const dup = await one("select 1 from loans where book_id=$1 and student_id=$2 and status in ('reserved','waitlist','borrowed')", [book_id, u.id]);
  if (dup) return json({ status: "exists" });
  const status = b.available > 0 ? "reserved" : "waitlist";
  await q("insert into loans (book_id, student_id, status, due_at) values ($1,$2,$3, now() + interval '3 days')", [book_id, u.id, status]);
  if (status === "reserved") await q("update books set available = available - 1 where id=$1", [book_id]);
  await notify(u.id, status === "reserved" ? `تم حجز «${b.title}»` : `أُضفت لقائمة انتظار «${b.title}»`, status === "reserved" ? "استلمه من A2-201 خلال ٣ أيام" : "سنبلغك عند توفر نسخة", "/library");
  return json({ status });
});
