import { apiUser } from "@/lib/auth";
import { handle } from "@/lib/api";
import { q } from "@/lib/db";
import { toIcs, type Section } from "@/lib/scheduler";

export const GET = handle(async (req: Request) => {
  await apiUser(["student"]);
  const ids = (new URL(req.url).searchParams.get("ids") || "").split(",").map(Number).filter(Boolean);
  const secs = await q<Section>(
    `select s.*, r.room_no, b.code as building_code, c.name_en from sections s join courses c on c.code=s.course_code
     left join rooms r on r.id=s.room_id left join buildings b on b.id=r.building_id where s.id = any($1)`,
    [ids]
  );
  return new Response(toIcs(secs), { headers: { "Content-Type": "text/calendar; charset=utf-8", "Content-Disposition": 'attachment; filename="murshid-schedule.ics"' } });
});
