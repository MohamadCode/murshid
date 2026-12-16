import { apiUser } from "@/lib/auth";
import { handle } from "@/lib/api";
import { aiEnabled, consumeQuota, streamText, textResponse, MODEL, langInstruction } from "@/lib/claude";
import { getLang } from "@/lib/i18n";

// Makes content accessible: image/PDF description (alt text), plain-language simplification.
export const POST = handle(async (req: Request) => {
  const u = await apiUser(["student"]);
  const lang = await getLang();
  const form = await req.formData();
  const mode = String(form.get("mode") || "describe");
  const text = String(form.get("text") || "");
  const file = form.get("file") as File | null;
  if (!aiEnabled() || !(await consumeQuota(u.id))) {
    return textResponse(lang === "en" ? "Demo mode: add ANTHROPIC_API_KEY so Claude can describe images and slides and simplify text." : "وضع العرض: أضف مفتاح Claude ليتمكن من وصف الصور والشرائح وتبسيط النصوص.");
  }
  const content: any[] = [];
  if (file && file.size) {
    if (file.size > 8 * 1024 * 1024) return textResponse("الملف أكبر من 8MB");
    const data = Buffer.from(await file.arrayBuffer()).toString("base64");
    if (file.type === "application/pdf") content.push({ type: "document", source: { type: "base64", media_type: "application/pdf", data } });
    else if (/^image\/(png|jpe?g|gif|webp)$/.test(file.type)) content.push({ type: "image", source: { type: "base64", media_type: file.type.replace("jpg", "jpeg"), data } });
    else return textResponse("صيغة غير مدعومة (PDF أو صورة فقط)");
  }
  const tasks: Record<string, string> = {
    describe: "Describe this visual content for a blind or low-vision student: give a short alt text (1 sentence), then a structured description of every chart, diagram, table and equation (read tables row by row, describe trends). For multi-page PDFs go page by page.",
    simplify: "Rewrite the content in plain language for a student with a learning difficulty: short sentences, one idea per bullet, define hard terms, add a 3-bullet summary at the top.",
    easy: "Convert to an 'easy read' version with very short sentences and a glossary of key terms.",
  };
  content.push({ type: "text", text: `${tasks[mode] || tasks.describe}\n\n${text}` });
  return streamText({ model: MODEL, max_tokens: 1500, system: `You are an accessibility assistant at a university. ${langInstruction(lang)}`, messages: [{ role: "user", content }] });
});
