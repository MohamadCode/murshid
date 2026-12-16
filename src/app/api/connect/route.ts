import { apiUser } from "@/lib/auth";
import { handle, json } from "@/lib/api";
import { q, one } from "@/lib/db";
import { notify } from "@/lib/notify";

export const POST = handle(async (req: Request) => {
  const u = await apiUser(["student"]);
  const b = await req.json();
  if (b.action === "group") {
    const members = [u.id, ...(b.members || []).map(Number)].slice(0, 8);
    const room = await one<any>("select r.room_no, bl.code from rooms r join buildings bl on bl.id=r.building_id where r.kind='study' and r.capacity <= 10 order by r.occupancy asc limit 1");
    const g = await one<{ id: number }>("insert into study_groups (course_code, name, slot, room, members) values ($1,$2,$3,$4,$5) returning id", [b.course_code, b.name || `${b.course_code} study group`, b.slot || "", room ? `${room.code}-${room.room_no}` : "", members]);
    for (const m of members) if (m !== u.id) await notify(m, `دعوة لمجموعة مذاكرة ${b.course_code}`, `من ${u.name_ar} · ${b.slot || ""} · ${room ? `${room.code}-${room.room_no}` : ""}`, "/connect");
    return json({ ok: true, id: g?.id, room });
  }
  if (b.action === "message") {
    await q("insert into messages (from_id, to_id, body) values ($1,$2,$3)", [u.id, b.to, String(b.body || "").slice(0, 1000)]);
    await notify(Number(b.to), `رسالة من ${u.name_ar}`, String(b.body || "").slice(0, 140), "/notifications");
    if (b.tutor) await q("update students set points = points + 15 where user_id=$1", [b.to]);
    return json({ ok: true });
  }
  if (b.action === "roommate") {
    await q("update students set seeking_roommate=$1, roommate=$2 where user_id=$3", [!!b.seeking, JSON.stringify(b.prefs || {}), u.id]);
    return json({ ok: true });
  }
  if (b.action === "join") {
    await q("update study_groups set members = array_append(members, $1) where id=$2 and not ($1 = any(members))", [u.id, b.group_id]);
    return json({ ok: true });
  }
  return json({ error: "unknown action" }, 400);
});
