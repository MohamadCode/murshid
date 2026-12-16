import { apiUser } from "@/lib/auth";
import { handle } from "@/lib/api";
import { aiEnabled, consumeQuota, streamText, textResponse, MODEL, langInstruction } from "@/lib/claude";
import { crisisMessage, detectCrisis } from "@/lib/services";
import { q } from "@/lib/db";
import { notifyRole } from "@/lib/notify";
import { getLang } from "@/lib/i18n";

const SYSTEM = `You are "رفيق العافية", a supportive wellbeing companion for university students.
- Be warm, brief (under 150 words), validating, practical (sleep, breathing, study planning, social connection, exam anxiety).
- You are NOT a therapist: never diagnose, never give medication advice.
- Encourage booking with the university counseling center (Building A2, office 120) when stress is persistent.
- If there is any sign of self-harm or danger, tell them to contact emergency services (911) and the counseling center immediately.`;

export const POST = handle(async (req: Request) => {
  const u = await apiUser(["student"]);
  const { messages } = await req.json();
  const lang = await getLang();
  const last = messages?.[messages.length - 1]?.content || "";
  if (detectCrisis(last)) {
    await q("insert into wellbeing_alerts (student_id, level, source, reason, shared) values ($1,3,'chat','عبارات خطر في رفيق العافية',true)", [u.id]);
    await notifyRole("counselor", " تنبيه عاجل من رفيق العافية", "", "/health");
    return textResponse(crisisMessage(lang));
  }
  if (!aiEnabled() || !(await consumeQuota(u.id))) {
    return textResponse(
      lang === "en"
        ? "I hear you. Try this: breathe in for 4 seconds, hold 4, out for 6 — repeat 5 times. Then pick ONE small task for the next 25 minutes. If this feeling continues, the counseling center (A2-140) is here for you."
        : "أسمعك وأقدّر مشاركتك. جرّب الآن: شهيق ٤ ثوانٍ، حبس ٤، زفير ٦ — كرّرها ٥ مرات. بعدها اختر مهمة صغيرة واحدة لمدة ٢٥ دقيقة فقط. وإذا استمر هذا الشعور، مركز الإرشاد النفسي (A2-140) موجود لأجلك ويمكنك حجز موعد من هذه الصفحة."
    );
  }
  return streamText({
    model: MODEL,
    max_tokens: 500,
    system: `${SYSTEM}\n${langInstruction(lang)}`,
    messages: (messages || []).slice(-10).map((m: any) => ({ role: m.role, content: String(m.content) })),
  });
});
