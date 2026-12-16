/** Verifies the Claude API key and model. */
import "./_env";
import Anthropic from "@anthropic-ai/sdk";

(async () => {
  if (!process.env.ANTHROPIC_API_KEY) throw new Error("ANTHROPIC_API_KEY is empty in .env.local");
  const model = process.env.CLAUDE_MODEL || "claude-haiku-4-5";
  const client = new Anthropic();
  const t0 = Date.now();
  const r = await client.messages.create({ model, max_tokens: 60, messages: [{ role: "user", content: "قل: مرحبًا من مُرشد — في جملة واحدة" }] });
  const text = r.content.map((b) => (b.type === "text" ? b.text : "")).join("");
  console.log(`✅ Claude works (${model}, ${Date.now() - t0} ms): ${text}`);
  console.log(`   tokens: in ${r.usage.input_tokens}, out ${r.usage.output_tokens}`);
})().catch((e) => { console.error("❌ Claude check failed:", e.message); process.exit(1); });
