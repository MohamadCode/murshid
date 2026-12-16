// Diagnostics: one tiny Claude call, with timing. /api/ai-test?key=SETUP_KEY
import { json } from "@/lib/api";
import { aiEnabled, apiKey, claude, MODEL } from "@/lib/claude";

export const maxDuration = 60;

export async function GET(req: Request) {
  const key = process.env.SETUP_KEY;
  if (!key || new URL(req.url).searchParams.get("key") !== key) return json({ error: "unauthorized" }, 401);
  // Shape of the stored value — helps spot a truncated or wrongly pasted key without revealing it
  const raw = process.env.ANTHROPIC_API_KEY || "";
  const clean = apiKey();
  const keyInfo = {
    raw_length: raw.length,
    clean_length: clean.length,
    starts_with: clean.slice(0, 14),
    ends_with: clean.slice(-4),
    had_spaces_or_newline: raw !== raw.trim(),
    had_quotes: /^['"]|['"]$/.test(raw.trim()),
    looks_like_api_key: clean.startsWith("sk-ant-api"),
    expected: "starts with sk-ant-api03- and is about 100-110 characters",
  };
  if (!aiEnabled()) return json({ ok: false, reason: "ANTHROPIC_API_KEY missing or malformed", keyInfo }, 200);
  const t0 = Date.now();
  try {
    const r = await claude().messages.create({ model: MODEL, max_tokens: 40, messages: [{ role: "user", content: "قل: جاهز" }] });
    return json({ ok: true, model: MODEL, keyInfo, ms: Date.now() - t0, reply: r.content.map((b) => (b.type === "text" ? b.text : "")).join(""), usage: r.usage });
  } catch (e: any) {
    return json({ ok: false, model: MODEL, keyInfo, ms: Date.now() - t0, status: e?.status, type: e?.error?.error?.type, message: e?.message?.slice(0, 300) }, 200);
  }
}
