import { apiUser } from "@/lib/auth";
import { handle } from "@/lib/api";
import { getStudent, computeRisk, recommendCourses, graduationPlan } from "@/lib/academics";
import { viewStudent } from "@/lib/viewer";
import { aiEnabled, consumeQuota, streamText, textResponse, MODEL, langInstruction } from "@/lib/claude";
import { getLang } from "@/lib/i18n";

export const POST = handle(async () => {
  const u = await apiUser(["student"]);
  const lang = await getLang();
  const s = await viewStudent(u);
  const [risk, rec, plan] = await Promise.all([computeRisk(s), recommendCourses(s), graduationPlan(s)]);
  const data = { gpa: s.gpa, prev_gpa: s.prev_gpa, credits: s.credits_done, goal: s.career_goal, risk, recommended: rec.list.map((r) => r.code), plan: plan.terms.map((t) => ({ term: t.term, courses: t.courses.map((c) => c.code) })) };
  if (!aiEnabled() || !(await consumeQuota(u.id))) {
    const ar = lang !== "en";
    return textResponse(
      (ar
        ? `### ملخص وضعك\n- مؤشر الخطر: **${risk.score}/100**\n- أهم الأسباب: ${risk.factors.map((f) => f.ar).join("، ") || "لا يوجد"}\n### خطوات مقترحة\n1. ابدأ بإعادة المقررات التي رسبت فيها (${rec.list.filter((r) => r.reasons.some((x) => x.en.startsWith("Previously"))).map((r) => r.code).join("، ") || "—"}).\n2. التزم بعبء ${rec.maxCredits} ساعة هذا الفصل.\n3. احجز جلسة أسبوعية مع مدرّس قرين من صفحة «زملاء الدراسة».\n4. تخرّجك المتوقع: **${plan.terms.at(-1)?.term}**.`
        : `### Summary\n- Risk: **${risk.score}/100**\n- Key factors: ${risk.factors.map((f) => f.en).join(", ") || "none"}\n### Next steps\n1. Retake failed courses first.\n2. Keep a ${rec.maxCredits}-credit load.\n3. Book a weekly peer tutor.\n4. Expected graduation: **${plan.terms.at(-1)?.term}**.`) + "\n\n_(وضع العرض التجريبي — أضف مفتاح Claude لشرح مخصّص)_"
    );
  }
  return streamText({
    model: MODEL,
    max_tokens: 900,
    system: `You are an academic advisor. Explain the student's situation and plan in a friendly, motivating, concrete way (max 220 words): 1) where they stand, 2) why these courses, 3) 3-4 specific actions for this term, 4) expected graduation. Base everything ONLY on the JSON data. ${langInstruction(lang)}`,
    messages: [{ role: "user", content: JSON.stringify(data) }],
  });
});
