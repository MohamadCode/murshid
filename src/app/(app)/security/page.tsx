import { requireUser } from "@/lib/auth";
import { getT } from "@/lib/i18n";
import { q } from "@/lib/db";
import { PageHeader } from "@/components/ui";
import { SecurityConsole } from "./console";

export default async function Security() {
  await requireUser(["security"]);
  const { t } = await getT();
  const buildings = await q<any>("select code, x, y, w, h, name_ar, name_en from buildings");
  return (
    <>
      <PageHeader tag={t("مركز الأمن والسلامة – إنترنت الأشياء", "Security center – IoT")} title={t("غرفة التحكم الأمني", "Security control room")} subtitle={t("بلاغات حيّة من التطبيق وأزرار الطوارئ والأساور الذكية، مع إشغال أماكن الدراسة. تتحدث كل ٤ ثوانٍ.", "Live alerts from the app, panic buttons and wristbands, plus study-space occupancy. Refreshes every 4 seconds.")} />
      <SecurityConsole buildings={buildings} />
    </>
  );
}
