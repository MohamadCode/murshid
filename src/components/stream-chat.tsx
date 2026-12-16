"use client";
import { useEffect, useRef, useState } from "react";
import { useT } from "./providers";
import { Markdown } from "./markdown";

export type SMsg = { role: "user" | "assistant"; content: string };

export async function streamPost(url: string, body: unknown, onText: (full: string) => void) {
  const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  if (!r.body) { onText(await r.text()); return; }
  const reader = r.body.getReader();
  const dec = new TextDecoder();
  let full = "";
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    full += dec.decode(value, { stream: true });
    onText(full);
  }
  if (!r.ok && !full) onText(`Error ${r.status}`);
}

export function StreamChat({ endpoint, extra = {}, suggestions = [], placeholder, height = "h-[420px]", intro }: {
  endpoint: string; extra?: Record<string, unknown>; suggestions?: string[]; placeholder?: string; height?: string; intro?: string;
}) {
  const t = useT();
  const [msgs, setMsgs] = useState<SMsg[]>(intro ? [{ role: "assistant", content: intro }] : []);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => { box.current?.scrollTo({ top: box.current.scrollHeight }); }, [msgs]);
  const send = async (text: string) => {
    if (!text.trim() || busy) return;
    const next: SMsg[] = [...msgs, { role: "user", content: text }];
    setMsgs([...next, { role: "assistant", content: "" }]);
    setInput("");
    setBusy(true);
    const history = next.filter((m, i) => !(i === 0 && m.role === "assistant"));
    await streamPost(endpoint, { ...extra, messages: history }, (full) => setMsgs([...next, { role: "assistant", content: full }]));
    setBusy(false);
  };
  return (
    <div className="flex flex-col rounded-xl border border-line bg-surface">
      <div ref={box} className={`${height} overflow-y-auto p-3 space-y-3`} aria-live="polite">
        {msgs.map((m, i) => (
          <div key={i} className={m.role === "user" ? "flex justify-end" : ""}>
            {m.role === "user" ? <div className="max-w-[85%] rounded-2xl bg-ink px-3 py-1.5 text-sm text-paper">{m.content}</div> : <div className="rounded-xl bg-paper p-3">{m.content ? <Markdown text={m.content} /> : <span className="animate-pulse text-sm text-muted">…</span>}</div>}
          </div>
        ))}
        {msgs.length === (intro ? 1 : 0) && suggestions.length > 0 && (
          <div className="flex flex-wrap gap-2">{suggestions.map((s) => <button key={s} onClick={() => send(s)} className="chip bg-brand-soft text-brand-dark hover:bg-brand hover:text-on-fill">{s}</button>)}</div>
        )}
      </div>
      <form onSubmit={(e) => { e.preventDefault(); send(input); }} className="flex gap-2 border-t border-line p-2">
        <input className="input" value={input} onChange={(e) => setInput(e.target.value)} placeholder={placeholder || t("اكتب رسالتك…", "Type a message…")} />
        <button disabled={busy} className="btn-primary">{t("إرسال", "Send")}</button>
      </form>
    </div>
  );
}
