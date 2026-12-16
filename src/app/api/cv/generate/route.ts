import { apiUser } from "@/lib/auth";
import { handle, json } from "@/lib/api";
import { q } from "@/lib/db";
import { getStudent, getTranscript } from "@/lib/academics";
import { viewStudent } from "@/lib/viewer";
import { aiEnabled, completeJSON, consumeQuota, MODEL_ADVANCED } from "@/lib/claude";

// Builds CV content from the student's real record (courses, projects, activities)
export const POST = handle(async (req: Request) => {
  const u = await apiUser(["student"]);
  const { lang = "en", projects = "", experience = "" } = await req.json();
  const s = await viewStudent(u);
  const tr = (await getTranscript(u.id)).filter((x) => x.status === "completed" && (x.points ?? 0) >= 3);
  const events = await q<any>("select e.title_en, e.volunteer_hours from event_rsvps r join events e on e.id=r.event_id where r.student_id=$1", [u.id]);
  const apps = await q<any>("select o.title, o.kind, a.status from applications a join opportunities o on o.id=a.opportunity_id where a.student_id=$1 and a.status='accepted'", [u.id]);
  const base = {
    name: lang === "ar" ? s.name_ar : s.name_en,
    email: s.email,
    headline: `${s.major_en} student${s.career_goal ? ` · Aspiring ${s.career_goal}` : ""}`,
    education: [{ degree: `B.Sc. ${s.major_en}`, school: "Future University", period: "2024 – Expected 2028", details: `GPA ${s.gpa}/4.00 · ${s.credits_done} credits completed` }],
    coursework: tr.map((x) => x.name_en).slice(0, 8),
    skills: s.skills,
    projects: projects ? String(projects).split("\n").filter(Boolean).map((p: string) => ({ title: p.split(":")[0], description: p.split(":").slice(1).join(":").trim() })) : [],
    experience: [...apps.map((a) => ({ title: a.title, org: "", period: "", bullets: [] as string[] })), ...(experience ? String(experience).split("\n").filter(Boolean).map((e: string) => ({ title: e, org: "", period: "", bullets: [] as string[] })) : [])],
    activities: events.map((e) => `${e.title_en}${e.volunteer_hours ? ` (${e.volunteer_hours} volunteer hours)` : ""}`),
    summary: "",
  };
  if (!aiEnabled() || !(await consumeQuota(u.id))) {
    base.summary = `Motivated ${s.major_en} student with hands-on experience in ${s.skills.slice(0, 3).join(", ")}, seeking opportunities as a ${s.career_goal || "junior professional"}.`;
    return json({ cv: base, demo: true });
  }
  const r = await completeJSON<any>({
    model: MODEL_ADVANCED,
    system: `You are a career coach. Improve this CV JSON for an ATS-friendly one-page CV in ${lang === "ar" ? "Arabic" : "English"}. Write a 2-3 line professional summary, rewrite project descriptions and experience as 2-3 action-verb bullets each (quantify only if numbers are given; never invent employers, dates, numbers or skills). Keep the same JSON shape; experience items get a "bullets" array.`,
    prompt: JSON.stringify(base),
    maxTokens: 2000,
  });
  return json({ cv: r || base });
});
