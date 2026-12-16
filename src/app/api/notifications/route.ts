import { apiUser } from "@/lib/auth";
import { handle, json } from "@/lib/api";
import { q } from "@/lib/db";
export const PATCH = handle(async () => {
  const u = await apiUser();
  await q("update notifications set read=true where user_id=$1", [u.id]);
  return json({ ok: true });
});
