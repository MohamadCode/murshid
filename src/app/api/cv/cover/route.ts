import { apiUser } from "@/lib/auth";
import { handle } from "@/lib/api";
import { one } from "@/lib/db";
import { aiEnabled, consumeQuota, streamText, textResponse, MODEL, langInstruction } from "@/lib/claude";
import { getLang } from "@/lib/i18n";
import { viewStudent } from "@/lib/viewer";

export const POST = handle(async (req: Request) => {
  const u = await apiUser(["student"]);
  const { jobText, kind = "cover" } = await req.json();
  const lang = await getLang();
  const cv = await one<{ data: any }>("select data from cvs where student_id=$1", [u.id]);
  const s = await viewStudent(u);
  const skills = Array.from(new Set([...(s.skills || []), ...((cv?.data?.skills as string[]) || [])]));
  // The job posting lists what the employer wants, not what the student has. Keep the letter to the CV's facts.
  const honesty =
    `The student's skills are exactly: ${JSON.stringify(skills)}. Mention only these skills and only projects, courses and experience that appear in the CV. ` +
    "Never claim a skill from the job posting that is not in that list; if the job asks for skills the student lacks, say briefly that they are keen to learn them. " +
    "Do not invent employers, dates, numbers or achievements.";
  if (!aiEnabled() || !(await consumeQuota(u.id))) return textResponse("_(وضع العرض — أضف مفتاح Claude لتوليد خطاب التقديم ونبذة LinkedIn)_");
  const task = kind === "linkedin"
    ? "Write a LinkedIn headline (max 120 chars) and an 'About' section (max 150 words) based on the CV."
    : "Write a concise cover letter (max 220 words) for the job below based ONLY on the CV facts. Leave [brackets] for unknown details.";
  return streamText({
    model: MODEL,
    max_tokens: 800,
    system: `${task} ${honesty} ${langInstruction(lang)}`,
    messages: [{ role: "user", content: `CV:\n${JSON.stringify(cv?.data || {})}\n\nJob:\n${jobText || "(general)"}` }],
  });
});
