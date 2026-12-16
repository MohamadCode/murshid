import { apiUser } from "@/lib/auth";
import { handle } from "@/lib/api";
import { aiEnabled, consumeQuota, streamText, textResponse, MODEL, langInstruction } from "@/lib/claude";
import { searchBooks } from "@/lib/services";
import { getLang } from "@/lib/i18n";

export const POST = handle(async (req: Request) => {
  const u = await apiUser(["student"]);
  const { topic, style = "APA" } = await req.json();
  const lang = await getLang();
  const books = await searchBooks(String(topic), [], 6);
  const catalog = books.map((b) => `- ${b.title} — ${b.author} (${b.year})`).join("\n");
  if (!aiEnabled() || !(await consumeQuota(u.id))) {
    return textResponse(`### ${lang === "en" ? "Library sources" : "مصادر من المكتبة"}\n${catalog || "—"}\n\n### ${style}\n${books.map((b) => `- ${b.author} (${b.year}). *${b.title}*.`).join("\n")}\n\n_(وضع العرض — أضف مفتاح Claude لخطة بحث كاملة)_`);
  }
  return streamText({
    model: MODEL,
    max_tokens: 1200,
    system: `You are a research librarian helping an undergraduate. Produce: 1) a refined research question, 2) 8 search keywords (Arabic + English) and Boolean search strings, 3) which of the library books below to start with and why, 4) ${style} references for those books, 5) tips for finding peer-reviewed articles (Google Scholar, university databases). Only cite the listed books as library holdings; do not invent other specific references. ${langInstruction(lang)}\n\nLibrary holdings:\n${catalog || "(none matched)"}`,
    messages: [{ role: "user", content: String(topic) }],
  });
});
