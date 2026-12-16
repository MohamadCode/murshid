import { getUser, logout } from "@/lib/auth";
import { json } from "@/lib/api";
import { audit } from "@/lib/audit";

export const dynamic = "force-dynamic";

export async function POST() {
  const u = await getUser();
  await logout();
  if (u) await audit(u, "auth.logout", {});
  return json({ ok: true });
}
