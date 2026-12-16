"use client";
import { useState } from "react";
import { useT } from "@/components/providers";
import { Badge } from "@/components/ui";
import { Markdown } from "@/components/markdown";
import { streamPost } from "@/components/stream-chat";

export function BookCard({ b, canReserve }: { b: any; canReserve?: boolean }) {
  const t = useT();
  const [status, setStatus] = useState("");
  const reserve = async () => {
    const r = await fetch("/api/library/reserve", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ book_id: b.id }) });
    setStatus((await r.json()).status);
  };
  const color = ["#b34a08", "#2563eb", "#047857", "#7c3aed", "#b81f63"][b.id % 5];
  return (
    <div className="flex gap-3 rounded-xl border border-line p-3">
      <div className="grid h-20 w-14 shrink-0 place-items-center rounded-md text-center text-[9px] font-bold leading-tight text-white p-1" style={{ background: color }}>{b.title.slice(0, 30)}</div>
      <div className="min-w-0 flex-1">
        <div className="font-semibold text-sm">{b.title}</div>
        <div className="text-xs text-muted">{b.author} · {b.year} · {b.category}</div>
        <p className="mt-1 text-xs line-clamp-2">{b.summary}</p>
        <div className="mt-1 flex flex-wrap items-center gap-1">
          {b.course_codes?.map((c: string) => <Badge key={c} tone="blue">{c}</Badge>)}
          <Badge tone={b.available > 0 ? "green" : "amber"}>{b.available}/{b.copies} {t("متاح", "available")}</Badge>
          {b.url && <a href={b.url} target="_blank" rel="noreferrer" className="text-xs text-brand">{t("نسخة إلكترونية", "e-copy")}</a>}
          {canReserve && (
            <button onClick={reserve} disabled={!!status} className="btn-ghost !py-0.5 !px-2 text-xs ms-auto">
              {status === "reserved" ? `${t("محجوز", "Reserved")}` : status === "waitlist" ? `${t("في الانتظار", "Waitlisted")}` : status === "exists" ? t("محجوز مسبقًا", "Already") : b.available > 0 ? t("احجز", "Reserve") : t("قائمة الانتظار", "Join waitlist")}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export function LibrarySearch({ categories, student }: { categories: string[]; student: boolean }) {
  const t = useT();
  const [qv, setQ] = useState("");
  const [cat, setCat] = useState("");
  const [res, setRes] = useState<{ books: any[]; expanded: string[] } | null>(null);
  const [busy, setBusy] = useState(false);
  const go = async (e?: React.FormEvent, query = qv) => {
    e?.preventDefault();
    setBusy(true);
    const r = await fetch(`/api/library/search?q=${encodeURIComponent(query)}&cat=${encodeURIComponent(cat)}`);
    setRes(await r.json());
    setBusy(false);
  };
  const examples = [t("أحتاج مرجع يشرح تعلم الآلة بشكل عملي", "a practical machine learning book"), t("كتب تساعدني في مقرر قواعد البيانات", "books for my database course"), t("كيف أدير وقتي وضغط الدراسة", "time and stress management")];
  return (
    <section className="card">
      <form onSubmit={go} className="flex flex-wrap gap-2">
        <input className="input flex-1 min-w-60" value={qv} onChange={(e) => setQ(e.target.value)} placeholder={t("عن ماذا تبحث؟", "What are you looking for?")} aria-label={t("بحث", "Search")} />
        <select className="input !w-auto" value={cat} onChange={(e) => setCat(e.target.value)} aria-label={t("التصنيف", "Category")}>
          <option value="">{t("كل التصنيفات", "All categories")}</option>
          {categories.map((c) => <option key={c}>{c}</option>)}
        </select>
        <button className="btn-primary" disabled={busy}>{busy ? "…" : `${t("بحث ذكي", "Smart search")}`}</button>
      </form>
      <div className="mt-2 flex flex-wrap gap-1">{examples.map((x) => <button key={x} onClick={() => { setQ(x); go(undefined, x); }} className="chip bg-gray-100 hover:bg-brand-soft">{x}</button>)}</div>
      {res && (
        <div className="mt-4">
          {res.expanded.length > 0 && <div className="mb-2 text-xs text-muted">{t("كلمات البحث المستنتجة:", "AI search terms:")} {res.expanded.join("، ")}</div>}
          {res.books.length === 0 ? <p className="text-sm text-muted">{t("لا نتائج.", "No results.")}</p> : <div className="grid gap-3 sm:grid-cols-2">{res.books.map((b) => <BookCard key={b.id} b={b} canReserve={student} />)}</div>}
        </div>
      )}
    </section>
  );
}

export function ResearchHelper() {
  const t = useT();
  const [topic, setTopic] = useState("");
  const [style, setStyle] = useState("APA");
  const [out, setOut] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <section className="card">
      <h2 className="font-bold mb-2">{t("مساعد البحث العلمي", "Research helper")}</h2>
      <textarea className="input" rows={2} placeholder={t("موضوع بحثك (مثال: أثر الذكاء الاصطناعي على التعليم)", "Your research topic")} value={topic} onChange={(e) => setTopic(e.target.value)} />
      <div className="mt-2 flex gap-2">
        <select className="input !w-auto" value={style} onChange={(e) => setStyle(e.target.value)}><option>APA</option><option>IEEE</option><option>MLA</option></select>
        <button className="btn-dark flex-1" disabled={!topic || busy} onClick={async () => { setBusy(true); await streamPost("/api/library/research", { topic, style }, setOut); setBusy(false); }}>{busy ? "…" : t("خطة بحث ومراجع", "Plan & references")}</button>
      </div>
      {out && <div className="mt-3 max-h-96 overflow-y-auto rounded-lg bg-paper p-2"><Markdown text={out} /></div>}
    </section>
  );
}
