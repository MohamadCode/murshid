"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useT } from "@/components/providers";

const empty = { title: "", author: "", year: "", category: "", language: "en", isbn: "", copies: "1", summary: "", keywords: "", course_codes: "", url: "" };

export function AddBook() {
  const t = useT();
  const router = useRouter();
  const [f, setF] = useState(empty);
  const [busy, setBusy] = useState("");
  const set = (k: keyof typeof empty) => (e: any) => setF({ ...f, [k]: e.target.value });
  const gen = async () => {
    setBusy("ai");
    const r = await fetch("/api/library/metadata", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ title: f.title, author: f.author }) });
    const j = await r.json();
    setF({ ...f, summary: j.summary || f.summary, keywords: (j.keywords || []).join(", "), category: j.category || f.category, course_codes: (j.course_codes || []).join(", "), language: j.language || f.language });
    setBusy("");
  };
  const save = async () => {
    setBusy("save");
    await fetch("/api/library/books", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(f) });
    setF(empty);
    setBusy("");
    router.refresh();
  };
  const field = (k: keyof typeof empty, label: string, props: any = {}) => (
    <div><label className="label" htmlFor={`bk-${k}`}>{label}</label><input id={`bk-${k}`} className="input" value={f[k]} onChange={set(k)} {...props} /></div>
  );
  return (
    <section className="card">
      <h2 className="font-bold mb-2">{t("إضافة كتاب جديد", "Add a new book")}</h2>
      <div className="space-y-2">
        {field("title", t("العنوان *", "Title *"))}
        {field("author", t("المؤلف", "Author"))}
        <button onClick={gen} disabled={!f.title || !!busy} className="btn-dark w-full !py-1.5 text-xs">{busy === "ai" ? "…" : `${t("توليد الملخص والتصنيف والمقررات بالذكاء الاصطناعي", "Generate summary, tags & courses with AI")}`}</button>
        <div className="grid grid-cols-2 gap-2">{field("year", t("السنة", "Year"), { type: "number" })}{field("copies", t("النسخ", "Copies"), { type: "number", min: 1 })}</div>
        <div className="grid grid-cols-2 gap-2">{field("category", t("التصنيف", "Category"))}{field("isbn", "ISBN")}</div>
        <div><label className="label">{t("الملخص", "Summary")}</label><textarea className="input" rows={3} value={f.summary} onChange={set("summary")} /></div>
        {field("keywords", t("كلمات مفتاحية (مفصولة بفاصلة)", "Keywords (comma separated)"))}
        {field("course_codes", t("رموز المقررات المرتبطة", "Linked course codes"), { dir: "ltr" })}
        {field("url", t("رابط النسخة الإلكترونية", "E-copy URL"), { dir: "ltr" })}
        <button onClick={save} disabled={!f.title || !!busy} className="btn-primary w-full">{busy === "save" ? "…" : t("حفظ الكتاب وإشعار طلاب المقررات", "Save & notify enrolled students")}</button>
      </div>
    </section>
  );
}

export function BulkImport() {
  const t = useT();
  const router = useRouter();
  const [msg, setMsg] = useState("");
  const onFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const [head, ...lines] = text.split(/\r?\n/).filter(Boolean);
    const cols = head.split(",").map((c) => c.trim());
    const books = lines.map((l) => {
      const cells = l.match(/("([^"]|"")*"|[^,]*)(,|$)/g)!.map((c) => c.replace(/,$/, "").replace(/^"|"$/g, "").replace(/""/g, '"'));
      return Object.fromEntries(cols.map((c, i) => [c, cells[i] || ""]));
    });
    const r = await fetch("/api/library/books", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ books }) });
    const j = await r.json();
    setMsg(t(`تمت إضافة ${j.added} كتاب`, `Added ${j.added} books`));
    router.refresh();
  };
  return (
    <section className="card">
      <h2 className="font-bold mb-1">{t("استيراد جماعي (CSV)", "Bulk import (CSV)")}</h2>
      <p className="text-xs text-muted mb-2" dir="ltr">title,author,year,category,language,copies,summary,keywords,course_codes,url</p>
      <input type="file" accept=".csv" onChange={onFile} className="text-sm" />
      {msg && <p className="mt-2 text-sm text-green-700">{msg}</p>}
    </section>
  );
}

export function InventoryRow({ b }: { b: any }) {
  const t = useT();
  const router = useRouter();
  const [copies, setCopies] = useState(b.copies);
  return (
    <tr>
      <td className="max-w-64"><div className="font-semibold">{b.title}</div><div className="text-[10px] text-muted line-clamp-1">{b.summary}</div></td>
      <td className="text-xs">{b.author}</td>
      <td className="text-xs">{b.category}</td>
      <td className="text-xs" dir="ltr">{b.course_codes.join(", ")}</td>
      <td><div className="flex gap-1"><input type="number" min={0} className="input !w-16 !py-0.5" value={copies} onChange={(e) => setCopies(Number(e.target.value))} aria-label={t("النسخ", "Copies")} />
        {copies !== b.copies && <button className="btn-ghost !py-0.5 !px-2 text-xs" onClick={async () => { await fetch("/api/library/books", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: b.id, copies }) }); router.refresh(); }}>{t("حفظ", "Save")}</button>}</div>
        <div className="text-[10px] text-muted">{b.available} {t("متاح", "avail.")}</div></td>
      <td><button className="text-xs text-red-600" onClick={async () => { if (confirm(t("حذف الكتاب؟", "Delete book?"))) { await fetch(`/api/library/books?id=${b.id}`, { method: "DELETE" }); router.refresh(); } }}>{t("حذف", "Delete")}</button></td>
    </tr>
  );
}
