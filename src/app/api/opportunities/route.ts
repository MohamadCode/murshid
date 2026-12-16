import { apiUser } from "@/lib/auth";
import { handle, json } from "@/lib/api";
import { q } from "@/lib/db";
import { matchOpportunity } from "@/lib/matching";
import { getStudent } from "@/lib/academics";
import { notify } from "@/lib/notify";

const arr = (v: unknown) => String(v || "").split(/[,،]/).map((x) => x.trim()).filter(Boolean);

export const POST = handle(async (req: Request) => {
  const u = await apiUser(["company"]);
  const b = await req.json();
  const rows = await q<any>(
    `insert into opportunities (company_id, company_name, title, kind, majors, min_gpa, min_credits, skills, city, duration, description, deadline, url)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13) returning *`,
    [u.id, u.name_ar, b.title, b.kind || "coop", arr(b.majors).map((m) => m.toUpperCase()), Number(b.min_gpa) || 0, Number(b.min_credits) || 0, arr(b.skills), b.city, b.duration, b.description, b.deadline, b.url || null]
  );
  // notify strongly matching students
  const ids = await q<{ user_id: number }>("select user_id from students where consent_matching");
  let notified = 0;
  for (const { user_id } of ids) {
    const s = await getStudent(user_id);
    if (!s) continue;
    const m = matchOpportunity(s, { ...rows[0], min_gpa: Number(rows[0].min_gpa) });
    if (m.score >= 75) { await notify(user_id, `فرصة جديدة تطابقك ${m.score}%`, `${b.title} – ${u.name_ar}`, "/internships"); notified++; }
  }
  return json({ ok: true, notified });
});
