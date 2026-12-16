import { apiUser } from "@/lib/auth";
import { handle, json } from "@/lib/api";
import { q } from "@/lib/db";

export const POST = handle(async (req: Request) => {
  const u = await apiUser(["student"]);
  const b = await req.json();
  await q(
    `update students set consent_wellbeing=$1, consent_matching=$2, financial_need=$3, interests=$4, free_slots=$5, study_style=$6 where user_id=$7`,
    [!!b.consent_wellbeing, !!b.consent_matching, !!b.financial_need, b.interests || [], b.free_slots || [], b.study_style || null, u.id]
  );
  return json({ ok: true });
});

// Right to erasure of wellbeing data (privacy)
export const DELETE = handle(async () => {
  const u = await apiUser(["student"]);
  await q("delete from wellbeing_alerts where student_id=$1 and status='closed'", [u.id]);
  return json({ ok: true });
});
