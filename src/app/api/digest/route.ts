import { apiUser } from "@/lib/auth";
import { handle } from "@/lib/api";
import { q } from "@/lib/db";
import { getStudent, computeRisk } from "@/lib/academics";
import { viewStudent } from "@/lib/viewer";
import { matchedOpportunities } from "@/lib/matching";
import { aiEnabled, complete, consumeQuota, langInstruction, textResponse } from "@/lib/claude";
import { getLang } from "@/lib/i18n";

export const GET = handle(async () => {
  const u = await apiUser(["student"]);
  const lang = await getLang();
  const s = await viewStudent(u);
  const [risk, opps, dl, ev] = await Promise.all([
    computeRisk(s),
    matchedOpportunities(s),
    q<any>("select title_ar, title_en, date::text, (date-current_date)::int as days from deadlines where date between current_date and current_date + 14 order by date"),
    q<any>("select title_ar, title_en, starts_at::date::text as day, location from events where starts_at between now() and now() + interval '7 days'"),
  ]);
  const ctx = { student: { name: s.name_ar, gpa: s.gpa, risk: risk.level, goal: s.career_goal }, deadlines: dl, events: ev, top_opportunities: opps.slice(0, 3).map((o) => ({ title: o.title, match: o.match.score, deadline: o.deadline })) };
  if (aiEnabled() && (await consumeQuota(u.id))) {
    const text = await complete({
      system: `You write a short, warm weekly digest for a university student (max 120 words) with 3 short sections: هذا الأسبوع / فرص لك / نصيحة الأسبوع. Use markdown bullets. ${langInstruction(lang)}`,
      prompt: JSON.stringify(ctx),
      maxTokens: 500,
    });
    return textResponse(text);
  }
  const ar = lang !== "en";
  const lines = [
    ar ? "### هذا الأسبوع" : "### This week",
    ...(dl.length ? dl.map((d) => `- ${ar ? d.title_ar : d.title_en} — ${ar ? `بعد ${d.days} يوم` : `in ${d.days} days`}`) : [ar ? "- لا مواعيد نهائية قريبة" : "- No close deadlines"]),
    ...ev.map((e) => `-  ${ar ? e.title_ar : e.title_en} (${e.day})`),
    ar ? "### فرص لك" : "### Opportunities",
    ...ctx.top_opportunities.map((o) => `- ${o.title} — **${o.match}%**`),
    ar ? "### نصيحة الأسبوع" : "### Tip of the week",
    risk.level !== "low"
      ? ar ? "- ركّز على المقررات التي تعثرت فيها، واحجز جلسة مع مدرّس قرين من صفحة «زملاء الدراسة»." : "- Focus on the courses you struggled with and book a peer tutor."
      : ar ? "- استمر! جرّب إضافة مهارة جديدة لسيرتك الذاتية هذا الأسبوع." : "- Keep going! Add a new skill to your CV this week.",
  ];
  return textResponse(lines.join("\n"));
});
