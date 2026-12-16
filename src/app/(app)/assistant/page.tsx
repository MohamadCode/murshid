import { requireUser } from "@/lib/auth";
import { getT } from "@/lib/i18n";
import { PageHeader } from "@/components/ui";
import { ChatClient } from "./chat";
import { Boundary } from "@/components/boundary";

export default async function AssistantPage() {
  await requireUser(["student"]);
  const { t } = await getT();
  return (
    <>
      <PageHeader
        tag={t("مساعد موحّد لكل الخدمات", "One assistant for every service")}
        title={t("المساعد الذكي «مُرشد»", "Murshid AI Assistant")}
        subtitle={t("اسأل عن أي شيء في حياتك الجامعية؛ المساعد يستدعي الخدمة المناسبة تلقائيًا ويمكنه تنفيذ إجراءات بعد موافقتك.", "Ask anything about university life; the assistant calls the right service and can take actions after you confirm.")}
      />
      <Boundary label="assistant-page">
        <ChatClient />
      </Boundary>
    </>
  );
}
