import { apiUser } from "@/lib/auth";
import { handle, json } from "@/lib/api";
import { q } from "@/lib/db";
import { aiEnabled, completeJSON } from "@/lib/claude";

// Generates summary, keywords, category and linked courses for a new book (saves librarian time)
export const POST = handle(async (req: Request) => {
  await apiUser(["librarian"]);
  const { title, author } = await req.json();
  const courses = await q<{ code: string; name_en: string }>("select code, name_en from courses");
  if (!aiEnabled()) {
    return json({ summary: `${title} — ${author}`, keywords: String(title).toLowerCase().split(/\s+/).filter((w: string) => w.length > 3).slice(0, 6), category: "General", course_codes: [], demo: true });
  }
  const r = await completeJSON<any>({
    system: `You are a university librarian assistant. Given a book title and author, return JSON {"summary": "2-sentence Arabic summary", "keywords": [6-10 English/Arabic keywords], "category": "short English category", "language": "en|ar", "course_codes": [codes from this list that the book supports]}. Course list: ${courses.map((c) => `${c.code}:${c.name_en}`).join("; ")}. If you don't know the book, infer carefully from the title and say so in the summary.`,
    prompt: `Title: ${title}\nAuthor: ${author || "unknown"}`,
    maxTokens: 600,
  });
  return json(r || {});
});
