import { apiUser } from "@/lib/auth";
import { handle, json } from "@/lib/api";
import { q, one } from "@/lib/db";
import { notify, notifyRole } from "@/lib/notify";

export const POST = handle(async (req: Request) => {
  const u = await apiUser(["student"]);
  const { action, building, note, lat, lng } = await req.json();
  const b = await one<any>("select code, x, y, w, h from buildings where code=$1", [building || "A2"]);
  const pos = b ? [b.x + b.w / 2, b.y + b.h / 2] : [null, null];
  if (action === "sos") {
    const loc = lat ? ` (GPS ${Number(lat).toFixed(5)}, ${Number(lng).toFixed(5)})` : "";
    const r = await one<{ id: number }>("insert into incidents (source, kind, student_id, building_code, x, y, note) values ('app','panic',$1,$2,$3,$4,$5) returning id", [u.id, b?.code, pos[0], pos[1], `${note || "طلب مساعدة من التطبيق"}${loc}`]);
    await notifyRole("security", " بلاغ طوارئ من طالب", `${u.name_ar} · ${b?.code}`, "/security");
    await notify(u.id, "تم إرسال بلاغ الطوارئ", "فريق الأمن في الطريق إليك. ابقَ في مكان آمن.", "/safety");
    return json({ ok: true, id: r?.id });
  }
  if (action === "escort-start") {
    const r = await one<{ id: number }>("insert into incidents (source, kind, student_id, building_code, x, y, note) values ('app','escort',$1,$2,$3,$4,$5) returning id", [u.id, b?.code, pos[0], pos[1], `رافقني: ${note || ""}`]);
    await notifyRole("security", " طلب «رافقني»", `${u.name_ar} من ${b?.code}`, "/security");
    return json({ ok: true, id: r?.id });
  }
  if (action === "escort-end") {
    await q("update incidents set status='resolved', resolved_at=now() where student_id=$1 and kind='escort' and status<>'resolved'", [u.id]);
    return json({ ok: true });
  }
  return json({ error: "unknown" }, 400);
});
