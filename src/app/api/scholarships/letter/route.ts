import { apiUser } from "@/lib/auth";
import { handle } from "@/lib/api";
import { one } from "@/lib/db";
import { getStudent } from "@/lib/academics";
import { viewStudent } from "@/lib/viewer";
import { aiEnabled, consumeQuota, streamText, textResponse, MODEL, langInstruction } from "@/lib/claude";
import { getLang } from "@/lib/i18n";

export const POST = handle(async (req: Request) => {
  const u = await apiUser(["student"]);
  const { scholarship_id, story } = await req.json();
  const lang = await getLang();
  const s = await viewStudent(u);
  const sc = await one<any>("select * from scholarships where id=$1", [scholarship_id]);
  if (!aiEnabled() || !(await consumeQuota(u.id))) {
    return textResponse(`**هيكل مقترح لخطاب الدافع:**\n1. تعريف بنفسك وتخصصك (${s.major_ar}).\n2. لماذا تتقدم لـ «${sc?.name_ar}».\n3. قصتك الشخصية: ${story || "(اكتب تجربتك)"}\n4. إنجازاتك ومهاراتك: ${s.skills.join("، ")}.\n5. كيف ستستفيد من المنحة وأهدافك المستقبلية.\n\n_(وضع العرض — أضف مفتاح Claude لصياغة كاملة)_`);
  }
  return streamText({
    model: MODEL,
    max_tokens: 900,
    system: `Help a student draft a scholarship motivation letter (250-300 words). Use ONLY facts given (major, skills, goal, and the student's own story). Leave [brackets] where personal details are missing. Keep the student's authentic voice; add a one-line reminder at the end that they should personalize and review it. ${langInstruction(lang)}`,
    messages: [{ role: "user", content: JSON.stringify({ scholarship: sc?.name_en, provider: sc?.provider, major: s.major_en, level: s.level, gpa: s.gpa, skills: s.skills, goal: s.career_goal, story }) }],
  });
});
