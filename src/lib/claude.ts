// Claude integration (Anthropic API). The API key never leaves the server.
import Anthropic from "@anthropic-ai/sdk";
import { q } from "./db";

export const MODEL = process.env.CLAUDE_MODEL || "claude-haiku-4-5";
export const MODEL_ADVANCED = process.env.CLAUDE_MODEL_ADVANCED || MODEL;

let client: Anthropic | null = null;
/** Tolerate values pasted with quotes, spaces or a trailing newline. */
export function apiKey(): string {
  return (process.env.ANTHROPIC_API_KEY || "").trim().replace(/^['"]|['"]$/g, "");
}
export function aiEnabled() {
  return apiKey().startsWith("sk-");
}
export function claude(): Anthropic {
  if (!aiEnabled()) throw new Error("ANTHROPIC_API_KEY is not set");
  if (!client) client = new Anthropic({ apiKey: apiKey() });
  return client;
}

/** Per-user daily quota to control cost. Returns false when the limit is reached. */
export async function consumeQuota(userId: number): Promise<boolean> {
  const limit = Number(process.env.DAILY_AI_LIMIT || 150);
  const rows = await q<{ count: number }>(
    `insert into ai_usage (user_id, day, count) values ($1, current_date, 1)
     on conflict (user_id, day) do update set count = ai_usage.count + 1
     returning count`,
    [userId]
  );
  return (rows[0]?.count ?? 0) <= limit;
}

export function langInstruction(lang: string) {
  return lang === "en"
    ? "Reply in clear English."
    : "أجب باللغة العربية الفصحى المبسطة. اكتب المصطلحات التقنية بالإنجليزية بين قوسين عند الحاجة.";
}

/** Simple one-shot completion returning text. */
export async function complete(opts: {
  system: string;
  prompt: string | Anthropic.MessageParam["content"];
  maxTokens?: number;
  model?: string;
}): Promise<string> {
  const res = await claude().messages.create({
    model: opts.model || MODEL,
    max_tokens: opts.maxTokens ?? 1500,
    system: opts.system,
    messages: [{ role: "user", content: opts.prompt }],
  });
  return res.content.map((b) => (b.type === "text" ? b.text : "")).join("");
}

/** Ask Claude for JSON and parse it safely. */
export async function completeJSON<T>(opts: { system: string; prompt: string; maxTokens?: number; model?: string }): Promise<T | null> {
  const text = await complete({
    ...opts,
    system: opts.system + "\nReturn ONLY valid JSON, no markdown fences, no commentary.",
  });
  const m = text.match(/[\[{][\s\S]*[\]}]/);
  if (!m) return null;
  try {
    return JSON.parse(m[0]) as T;
  } catch {
    return null;
  }
}

/** Stream plain text back to the browser. */
export function streamText(params: Anthropic.MessageCreateParamsNonStreaming): Response {
  const encoder = new TextEncoder();
  const body = new ReadableStream({
    async start(controller) {
      try {
        const stream = claude().messages.stream(params);
        stream.on("text", (t) => controller.enqueue(encoder.encode(t)));
        await stream.finalMessage();
      } catch (e) {
        controller.enqueue(encoder.encode(`\n\n[خطأ من Claude: ${(e as Error).message}]`));
      }
      controller.close();
    },
  });
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-cache" } });
}

export function textResponse(text: string): Response {
  return new Response(text, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}

export const NO_KEY_AR =
  " وضع العرض التجريبي: لم يُضبط مفتاح Claude (`ANTHROPIC_API_KEY`) بعد، لذلك هذه إجابة تجريبية. أضف المفتاح في ملف ‎.env.local‎ ثم أعد تشغيل النظام.";
export const NO_KEY_EN =
  " Demo mode: `ANTHROPIC_API_KEY` is not configured, so this is a sample answer. Add the key to .env.local and restart.";
