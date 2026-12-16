import { q, one } from "./db";
import { notifyRole } from "./notify";

export async function handleDeviceEvent(ev: { device_id: string; type: string; value?: any; student_id?: number }) {
  const dev = await one<any>("select * from iot_devices where id=$1", [ev.device_id]);
  if (!dev && ev.type !== "fall") throw new Error("unknown device");
  await q("update iot_devices set last_seen=now(), last_value=$1 where id=$2", [JSON.stringify(ev.value || {}), ev.device_id]);
  if (ev.type === "occupancy" && dev?.room_id) {
    const count = Math.max(0, Number(ev.value?.count) || 0);
    await q("update rooms set occupancy=least(capacity, $1) where id=$2", [count, dev.room_id]);
    return { ok: true };
  }
  if (ev.type === "panic" || ev.type === "fall") {
    const b = await one<any>("select code, x, y, w, h from buildings where code=$1", [dev?.building_code || ev.value?.building || "A2"]);
    await q("insert into incidents (source, kind, student_id, device_id, building_code, x, y, note) values ($1,$2,$3,$4,$5,$6,$7,$8)", [
      ev.type === "fall" ? "wearable" : "device", ev.type, ev.student_id || null, ev.device_id, b?.code, b ? b.x + b.w / 2 : null, b ? b.y + b.h / 2 : null,
      ev.type === "fall" ? "كشف سقوط من السوار الذكي" : "ضغط زر الطوارئ",
    ]);
    await notifyRole("security", ev.type === "fall" ? " كشف سقوط" : " زر طوارئ", `${b?.code || ""}`, "/security");
    return { ok: true, incident: true };
  }
  return { ok: true };
}
