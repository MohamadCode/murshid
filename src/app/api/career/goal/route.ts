import { apiUser } from "@/lib/auth";
import { handle, json } from "@/lib/api";
import { q } from "@/lib/db";
import { CAREER_PATHS } from "@/lib/careers-data";

export const POST = handle(async (req: Request) => {
  const u = await apiUser(["student"]);
  const { goal, addSkill, removeSkill } = await req.json();
  if (goal && CAREER_PATHS[goal]) await q("update students set career_goal=$1 where user_id=$2", [goal, u.id]);
  if (addSkill) await q("update students set skills = array_append(array_remove(skills, $1), $1) where user_id=$2", [String(addSkill).trim(), u.id]);
  if (removeSkill) await q("update students set skills = array_remove(skills, $1) where user_id=$2", [removeSkill, u.id]);
  return json({ ok: true });
});
