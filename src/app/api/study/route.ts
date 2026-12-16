// Study companion powered by Claude (Haiku 4.5 by default).
// source = "course": retrieves the most relevant pages from the uploaded course materials (RAG) and cites page numbers.
// source = "file":   the student's own PDF (≤ ~4MB) is sent directly so Claude can read text AND visuals (diagrams, equations).
import type Anthropic from "@anthropic-ai/sdk";
import { apiUser } from "@/lib/auth";
import { handle, json } from "@/lib/api";
import { q } from "@/lib/db";
import { searchMaterials, type PageHit } from "@/lib/services";
import { aiEnabled, claude, completeJSON, consumeQuota, streamText, textResponse, MODEL, langInstruction } from "@/lib/claude";
import { getLang } from "@/lib/i18n";

export const maxDuration = 120;

const LEVEL: Record<string, string> = {
  simple: "Explain like to a beginner: very simple words, everyday analogies, one idea at a time.",
  medium: "Explain clearly at undergraduate level with examples.",
  advanced: "Explain rigorously with technical depth, edge cases and connections to other topics.",
};

async function retrieve(course: string, question: string, messages: any[]): Promise<PageHit[]> {
  const pageMatch = question.match(/(?:شريحة|الشريحة|صفحة|الصفحة|slide|page)\s*(?:رقم\s*)?(\d+)/i);
  if (pageMatch) {
    const n = Number(pageMatch[1]);
    const rows = await q<PageHit>(
      "select p.material_id, m.title, p.course_code, p.page_no, p.content, 1 as score from material_pages p join materials m on m.id=p.material_id where p.course_code=$1 and p.page_no between $2 and $3 order by abs(p.page_no - $4), m.id limit 6",
      [course, n - 1, n + 1, n]
    );
    if (rows.length) return rows;
  }
  let extra: string[] = [];
  if (aiEnabled() && process.env.EXPAND_QUERIES === "1") {
    // Let Claude turn an Arabic/colloquial question into English technical search terms (materials are often in English)
    const r = await completeJSON<{ terms: string[] }>({
      system: 'Give 4-8 search terms (English technical terms + original-language keywords) to find textbook pages answering the question. JSON {"terms": [...]}',
      prompt: `${messages.slice(-3).map((m: any) => m.content).join("\n")}\n${question}`,
      maxTokens: 150,
    }).catch(() => null);
    extra = r?.terms || [];
  }
  return searchMaterials(question, course, 8, extra);
}

export const POST = handle(async (req: Request) => {
  const u = await apiUser(["student"]);
  const lang = await getLang();
  const b = await req.json();
  const { mode = "explain", source = "course", course, level = "medium", socratic = false, fileBase64, fileName } = b;
  const messages: { role: "user" | "assistant"; content: string }[] = (b.messages || []).slice(-8);
  const question: string = messages[messages.length - 1]?.content || b.question || "";

  let pages: PageHit[] = [];
  if (source === "course" && course) pages = await retrieve(course, question || mode, messages);
  const context = pages.map((p) => `<page source="${p.title}" course="${p.course_code}" page="${p.page_no}">\n${p.content.slice(0, 3500)}\n</page>`).join("\n");

  if (!aiEnabled() || !(await consumeQuota(u.id))) {
    if (mode === "quiz") return json({ demo: true, questions: [{ q: lang === "en" ? "Which normal form removes transitive dependencies?" : "أي صيغة تطبيع تزيل الاعتماديات المتعدية؟", options: ["1NF", "2NF", "3NF", "BCNF"], answer: 2, explain: "3NF" }] });
    if (mode === "flashcards") return json({ demo: true, cards: [{ front: "Primary key", back: lang === "en" ? "Uniquely identifies each row" : "يميّز كل صف بشكل فريد" }] });
    const ar = lang !== "en";
    return textResponse(
      pages.length
        ? `${ar ? "**أهم ما وجدته في المنهج:**" : "**From the course material:**"}\n\n${pages.slice(0, 3).map((p) => `- ${p.content.slice(0, 280)}… _(${ar ? "المصدر" : "Source"}: ${p.title} – ${ar ? "صفحة" : "p."} ${p.page_no})_`).join("\n")}\n\n_${ar ? "وضع العرض: أضف مفتاح Claude ليشرح Haiku 4.5 هذه الصفحات بأسلوب مبسّط." : "Demo mode: add a Claude key for full explanations."}_`
        : ar ? "لم أجد صفحات مطابقة في مناهج هذا المقرر. (وضع العرض: أضف مفتاح Claude)" : "No matching pages found. (Demo mode)"
    );
  }

  const system = `You are "مساعد شرح المقررات", a patient university tutor. ${LEVEL[level] || LEVEL.medium}
${source === "course" ? `Use the course pages provided inside <page> tags as your primary source and cite them like (المصدر: <source> – صفحة <page>). If the pages don't cover the question, say so, then answer from general knowledge and label it clearly as such.` : "Use the attached document as your primary source and cite slide/page numbers."}
${socratic ? "SOCRATIC MODE: do not give the final answer directly. Guide the student with hints and questions, one step at a time." : ""}
Academic integrity: help the student understand; do not complete graded assignments.
Use short headings, bullet points, simple examples, and end with a one-line "الخلاصة". ${langInstruction(lang)}`;

  const docBlock: Anthropic.ContentBlockParam[] = [];
  if (source === "file" && fileBase64) {
    docBlock.push({ type: "document", source: { type: "base64", media_type: "application/pdf", data: fileBase64 }, title: fileName || "lecture.pdf", cache_control: { type: "ephemeral" } } as any);
  }
  if (context) docBlock.push({ type: "text", text: `Course material excerpts:\n${context}`, cache_control: { type: "ephemeral" } } as any);

  if (mode === "quiz" || mode === "flashcards") {
    const instruction = mode === "quiz"
      ? `Create 5 multiple-choice questions (4 options each) that test understanding of ${question || "the material"}. JSON {"questions":[{"q":"","options":["","","",""],"answer":0,"explain":"short explanation with page citation"}]}`
      : `Create 8 flashcards for ${question || "the key concepts"}. JSON {"cards":[{"front":"","back":""}]}`;
    const res = await claude().messages.create({
      model: MODEL,
      max_tokens: 2000,
      system: `${system}\nReturn ONLY valid JSON.`,
      messages: [{ role: "user", content: [...docBlock, { type: "text", text: instruction }] }],
    });
    const text = res.content.map((c) => (c.type === "text" ? c.text : "")).join("");
    const m = text.match(/\{[\s\S]*\}/);
    try { return json({ ...JSON.parse(m ? m[0] : "{}"), sources: pages.map((p) => ({ title: p.title, page: p.page_no })) }); } catch { return json({ error: "parse", raw: text }, 500); }
  }

  const task = mode === "summary" ? "Summarize the material into a structured study sheet (key ideas, definitions, formulas, examples, likely exam points)." : "";
  const apiMessages: Anthropic.MessageParam[] = messages.map((m, i) =>
    i === 0 && m.role === "user" ? { role: "user", content: [...docBlock, { type: "text", text: `${task}\n${m.content}` }] } : { role: m.role, content: m.content }
  );
  if (!apiMessages.length) apiMessages.push({ role: "user", content: [...docBlock, { type: "text", text: task || "Explain the main ideas." }] });
  return streamText({ model: MODEL, max_tokens: 2000, system, messages: apiMessages });
});
