import { requireUser } from "@/lib/auth";
import { getT } from "@/lib/i18n";
import { q } from "@/lib/db";
import { PageHeader } from "@/components/ui";
import { CampusMap } from "./map";

export default async function MapPage({ searchParams }: { searchParams: Promise<{ b?: string; r?: string; tour?: string }> }) {
  await requireUser();
  const { t } = await getT();
  const sp = await searchParams;
  const buildings = await q<any>("select * from buildings order by code");
  const rooms = await q<any>("select r.*, b.code as building_code from rooms r join buildings b on b.id=r.building_id order by b.code, r.floor, r.room_no");
  const incidents = await q<any>("select building_code from incidents where status<>'resolved'");
  return (
    <>
      <PageHeader tag={t("الحرم الجامعي", "Campus")} title={t("خريطة الحرم الجامعي", "Campus map")} subtitle={t("ابحث باسم أو رقم المبنى والقاعة أو اسم المكتب الإداري، واحصل على المسار (والمسار الميسّر).", "Search by building/room number or office name and get walking (or step-free) directions.")} />
      <CampusMap buildings={buildings} rooms={rooms} initialB={sp.b} initialR={sp.r} tour={!!sp.tour} alerts={incidents.map((i) => i.building_code)} />
    </>
  );
}
