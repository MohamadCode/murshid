import { apiUser } from "@/lib/auth";
import { handle } from "@/lib/api";
import { getStudent } from "@/lib/academics";
import { viewStudent } from "@/lib/viewer";
import { aiEnabled, consumeQuota, streamText, textResponse, MODEL, langInstruction } from "@/lib/claude";
import { getLang } from "@/lib/i18n";

export const POST = handle(async (req: Request) => {
  const u = await apiUser(["student"]);
  const { messages, role } = await req.json();
  const lang = await getLang();
  const s = await viewStudent(u);
  const job = role || s.career_goal || "Software Engineer";
  if (!aiEnabled() || !(await consumeQuota(u.id))) {
    const n = (messages || []).filter((m: any) => m.role === "user").length;
    const qs = lang === "en"
      ? ["Tell me about yourself.", `Why do you want to work as a ${job}?`, "Describe a project you are proud of.", "Tell me about a time you worked in a team under pressure.", "Thank you! (Demo mode: add a Claude key for real feedback.)"]
      : ["عرّفني بنفسك.", `لماذا تريد العمل كـ ${job}؟`, "حدثني عن مشروع تفخر به.", "صف موقفًا عملت فيه ضمن فريق تحت ضغط.", "شكرًا لك! (وضع العرض: أضف مفتاح Claude للحصول على تقييم حقيقي.)"];
    return textResponse(`**${lang === "en" ? "Question" : "السؤال"} ${Math.min(n + 1, 5)}:** ${qs[Math.min(n, 4)]}`);
  }
  return streamText({
    model: MODEL,
    max_tokens: 600,
    system: `You are a friendly but professional interviewer for a junior/intern "${job}" role. The candidate: ${s.major_en} student, level ${s.level}, skills ${s.skills.join(", ")}.
Conduct a mock interview: ask ONE question at a time (mix behavioral + technical, 5 questions total). After each answer give brief feedback (a strength + an improvement using the STAR method) then ask the next question. After the 5th answer give a final score out of 10 with 3 concrete tips. ${langInstruction(lang)}`,
    messages: (messages || []).length ? messages.slice(-14) : [{ role: "user", content: lang === "en" ? "Start the interview." : "ابدأ المقابلة." }],
  });
});
