import { apiUser } from "@/lib/auth";
import { handle } from "@/lib/api";
import { chat, type Card } from "@/lib/assistant";
import { consumeQuota } from "@/lib/claude";
import { getLang } from "@/lib/i18n";

export const maxDuration = 60;
export const dynamic = "force-dynamic";

/**
 * Streams newline-delimited JSON so the first byte leaves the server immediately.
 * That keeps the connection alive through proxies/CDNs while the tool loop runs,
 * and lets the UI show which service is being called.
 * Events: {type:"ready"} {type:"thinking"} {type:"tool",name} {type:"ping"} {type:"done",reply,cards,tools}
 */
export const POST = handle(async (req: Request) => {
  const u = await apiUser(["student"]);
  const lang = await getLang();
  let messages: { role: "user" | "assistant"; content: string }[] = [];
  try {
    const body = await req.json();
    messages = Array.isArray(body?.messages) ? body.messages : [];
  } catch {
    messages = [];
  }

  const enc = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      let open = true;
      const send = (o: unknown) => {
        if (!open) return;
        try {
          controller.enqueue(enc.encode(JSON.stringify(o) + "\n"));
        } catch {
          open = false;
        }
      };
      send({ type: "ready" });
      const beat = setInterval(() => send({ type: "ping" }), 4000);
      try {
        if (!(await consumeQuota(u.id))) {
          send({
            type: "done",
            reply: lang === "en" ? "You reached today's question limit. Try again tomorrow." : "وصلت للحد اليومي من الأسئلة. حاول غدًا.",
            cards: [],
            tools: [],
          });
        } else {
          const res = await chat(u.id, messages.slice(-12), lang, (e) => send(e));
          const seen = new Set<string>();
          const cards = (res.cards || []).filter((c: Card) => c && !seen.has(c.type) && seen.add(c.type) !== undefined);
          send({ type: "done", reply: res.reply, cards, tools: res.tools });
        }
      } catch (e) {
        const msg = (e as Error)?.message || "server error";
        console.error("[api/assistant]", e);
        send({
          type: "done",
          reply:
            (lang === "en" ? " The assistant hit an error: " : " حدث خطأ في المساعد: ") + msg,
          cards: [],
          tools: [],
          error: msg,
        });
      } finally {
        clearInterval(beat);
        open = false;
        try {
          controller.close();
        } catch {}
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-cache, no-store, no-transform",
      "X-Accel-Buffering": "no",
      Connection: "keep-alive",
    },
  });
});
