import { apiUser } from "@/lib/auth";
import { handle, json } from "@/lib/api";
import { q } from "@/lib/db";
import { handleDeviceEvent } from "@/lib/iot";
import { notify } from "@/lib/notify";

export const GET = handle(async () => {
  await apiUser(["security"]);
  const [incidents, devices, rooms, stats] = await Promise.all([
    q<any>("select i.*, u.name_ar, u.name_en from incidents i left join users u on u.id=i.student_id order by (i.status='resolved'), i.created_at desc limit 30"),
    q<any>("select * from iot_devices order by kind, id"),
    q<any>("select r.id, r.room_no, r.name_ar, r.name_en, r.capacity, r.occupancy, b.code from rooms r join buildings b on b.id=r.building_id where r.kind='study' order by b.code"),
    q<any>("select count(*) filter (where status<>'resolved')::int as open, round(avg(extract(epoch from (resolved_at-created_at))/60) filter (where resolved_at is not null)::numeric,1)::float as avg_min, count(*) filter (where created_at > now() - interval '1 day')::int as today from incidents"),
  ]);
  return json({ incidents, devices, rooms, stats: stats[0] });
});

export const PATCH = handle(async (req: Request) => {
  await apiUser(["security"]);
  const { id, status, note } = await req.json();
  const rows = await q<any>("update incidents set status=$1, note=coalesce($2,note), resolved_at=case when $1='resolved' then now() else resolved_at end where id=$3 returning student_id", [status, note ?? null, id]);
  if (rows[0]?.student_id && status === "ack") await notify(rows[0].student_id, " فريق الأمن استلم بلاغك وفي الطريق", "", "/safety");
  return json({ ok: true });
});

export const POST = handle(async (req: Request) => {
  await apiUser(["security"]);
  const b = await req.json();
  if (b.action === "broadcast") {
    await q("insert into broadcasts (title, body, level) values ($1,$2,$3)", [b.title, b.body, b.level || "warning"]);
    await q("insert into notifications (user_id, title, body, link) select id, $1, $2, '/safety' from users where role='student'", [` ${b.title}`, b.body]);
    return json({ ok: true });
  }
  if (b.action === "simulate") {
    // In-app simulator (same code path as real devices)
    if (b.kind === "occupancy") {
      const devs = await q<any>("select d.id, r.capacity from iot_devices d join rooms r on r.id=d.room_id where d.kind='occupancy'");
      for (const d of devs) await handleDeviceEvent({ device_id: d.id, type: "occupancy", value: { count: Math.floor(Math.random() * d.capacity), capacity: d.capacity } });
      return json({ ok: true, updated: devs.length });
    }
    if (b.kind === "panic") return json(await handleDeviceEvent({ device_id: b.device_id || "PANIC-A2", type: "panic", value: { battery: 88 } }));
    if (b.kind === "fall") {
      const sara = await q<any>("select id from users where email='student@murshid.edu'");
      await q("insert into iot_devices (id, kind, building_code, label_ar, label_en) values ('WEAR-01','wearable','A2','سوار ذكي – سارة','Wristband – Sara') on conflict (id) do nothing");
      return json(await handleDeviceEvent({ device_id: "WEAR-01", type: "fall", student_id: sara[0]?.id, value: { building: "A2", hr: 118 } }));
    }
  }
  return json({ error: "unknown" }, 400);
});
