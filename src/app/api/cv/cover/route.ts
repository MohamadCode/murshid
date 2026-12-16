import { apiUser } from "@/lib/auth";
import { handle } from "@/lib/api";
import { one } from "@/lib/db";
import { aiEnabled, consumeQuota, streamText, textResponse, MODEL, langInstruction } from "@/lib/claude";
import { getLang } from "@/lib/i18n";

export const POST = handle(async (req: Request) => {
  const u = await apiUser(["student"]);
  const { jobText, kind = "cover" } = await req.json();
  const lang = await getLang();
  const cv = await one<{ data: any }>("select data from cvs where student_id=$1", [u.id]);
  if (!aiEnabled() || !(await consumeQuota(u.id))) return textResponse("_(وضع العرض — أضف مفتاح Claude لتوليد خطاب التقديم ونبذة LinkedIn)_");
  const task = kind === "linkedin"
    ? "Write a LinkedIn headline (max 120 chars) and an 'About' section (max 150 words) based on the CV."
    : "Write a concise cover letter (max 220 words) for the job below based ONLY on the CV facts. Leave [brackets] for unknown details.";
  return streamText({
    model: MODEL,
    max_tokens: 800,
    system: `${task} ${langInstruction(lang)}`,
    messages: [{ role: "user", content: `CV:\n${JSON.stringify(cv?.data || {})}\n\nJob:\n${jobText || "(general)"}` }],
  });
});
