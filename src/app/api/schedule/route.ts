import { apiUser } from "@/lib/auth";
import { handle, json } from "@/lib/api";
import { buildSchedules } from "@/lib/scheduler";

export const POST = handle(async (req: Request) => {
  const u = await apiUser(["student"]);
  const { courses, prefs } = await req.json();
  return json(await buildSchedules(u.id, courses || [], prefs || {}));
});
