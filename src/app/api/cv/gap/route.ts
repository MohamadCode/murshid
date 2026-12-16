import { apiUser } from "@/lib/auth";
import { handle, json } from "@/lib/api";
import { getStudent } from "@/lib/academics";
import { viewStudent } from "@/lib/viewer";
import { CAREER_PATHS } from "@/lib/careers-data";
import { q } from "@/lib/db";
import { aiEnabled, completeJSON, consumeQuota } from "@/lib/claude";

// Skill-gap analysis between the student and a target job posting / career path
export const POST = handle(async (req: Request) => {
  const u = await apiUser(["student"]);
  const { jobText = "", goal } = await req.json();
  const s = await viewStudent(u);
  const courses = await q<any>("select code, name_en, skills from courses where major_code=$1 or major_code is null", [s.major_code]);
  const mine = new Set(s.skills.map((x) => x.toLowerCase()));
  let required: string[] = CAREER_PATHS[goal || s.career_goal || ""]?.skills || [];
  if (jobText && aiEnabled() && (await consumeQuota(u.id))) {
    const r = await completeJSON<{ skills: string[] }>({ system: 'Extract the required skills from this job posting as short English skill names. JSON {"skills": [...]} (max 12).', prompt: jobText, maxTokens: 300 });
    if (r?.skills?.length) required = r.skills;
  } else if (jobText) {
    const pool = ["Python", "SQL", "Java", "JavaScript", "React", "Power BI", "Excel", "Git", "Linux", "Docker", "Cloud", "Machine learning", "Communication", "Leadership", "Cybersecurity", "Networking", "Statistics", "Data visualization", "Agile", "Tableau"];
    required = pool.filter((p) => jobText.toLowerCase().includes(p.toLowerCase()));
  }
  const have = required.filter((r) => mine.has(r.toLowerCase()));
  const missing = required.filter((r) => !mine.has(r.toLowerCase()));
  const howTo = missing.map((m) => ({
    skill: m,
    courses: courses.filter((c) => (c.skills || []).some((k: string) => k.toLowerCase() === m.toLowerCase())).map((c) => `${c.code} ${c.name_en}`),
  }));
  return json({ required, have, missing, howTo, score: required.length ? Math.round((have.length / required.length) * 100) : 0 });
});
