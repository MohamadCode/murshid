import { requireUser } from "@/lib/auth";
import { getT } from "@/lib/i18n";
import { q } from "@/lib/db";
import { PageHeader, Card, Badge } from "@/components/ui";
import { SosPanel } from "./sos";

export default async function Safety() {
  const u = await requireUser(["student"]);
  const { t } = await getT();
  const buildings = await q<any>("select code, name_ar, name_en from buildings order by code");
  const mine = await q<any>("select * from incidents where student_id=$1 order by created_at desc limit 5", [u.id]);
  const casts = await q<any>("select * from broadcasts order by created_at desc limit 3");
  const devices = await q<any>("select id, kind, building_code, last_seen from iot_devices where kind in ('panic','wearable') order by id");
  return (
    <>
      <PageHeader tag={t("الأمن والسلامة", "Campus safety")} title={t("السلامة والطوارئ", "Safety & emergency")} subtitle={t("زر طوارئ يصل مباشرة لمركز الأمن مع موقعك، وخاصية «رافقني» عند التنقل ليلًا، وتنبيهات عامة فورية.", "An SOS button that reaches campus security with your location, a 'walk with me' escort and instant broadcasts.")} />
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2"><SosPanel buildings={buildings} active={mine.some((m) => m.kind === "escort" && m.status !== "resolved")} /></div>
        <div className="space-y-4">
          <Card title={t("أرقام مهمة", "Important numbers")}>
            <ul className="text-sm space-y-1">
              <li> {t("الطوارئ الموحد", "Emergency")}: <a className="text-brand font-bold" href="tel:911">911</a></li>
              <li> {t("أمن الجامعة (تجريبي)", "Campus security (demo)")}: <span dir="ltr">ext. 1111</span></li>
              <li> {t("المركز الصحي A2 (٢٤ ساعة)", "Health center A2 (24/7)")}</li>
            </ul>
          </Card>
          <Card title={t("التنبيهات العامة", "Broadcasts")}>
            {casts.length === 0 ? <p className="text-sm text-muted">—</p> : <ul className="text-sm space-y-2">{casts.map((c) => <li key={c.id}><b>{c.title}</b><div className="text-xs text-muted">{c.body}</div></li>)}</ul>}
          </Card>
          <Card title={t("بلاغاتي", "My reports")}>
            {mine.length === 0 ? <p className="text-sm text-muted">—</p> : <ul className="text-sm space-y-1">{mine.map((m) => <li key={m.id} className="flex justify-between"><span>{m.kind} · {m.building_code}</span><Badge tone={m.status === "resolved" ? "green" : m.status === "ack" ? "blue" : "red"}>{m.status}</Badge></li>)}</ul>}
          </Card>
          <Card title={t("أزرار الطوارئ الذكية في الحرم", "Smart panic buttons on campus")}>
            <ul className="text-xs space-y-0.5">{devices.map((d) => <li key={d.id}> {d.id} · {d.building_code}</li>)}</ul>
          </Card>
        </div>
      </div>
    </>
  );
}
