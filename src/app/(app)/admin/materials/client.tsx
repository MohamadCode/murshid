"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useT } from "@/components/providers";

export function UploadMaterial({ courses }: { courses: string[] }) {
  const t = useT();
  const router = useRouter();
  const [course, setCourse] = useState(courses[0] || "");
  const [title, setTitle] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [log, setLog] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const upload = async () => {
    setBusy(true);
    for (const f of files) {
      setLog((l) => [...l, `${f.name}`]);
      const fd = new FormData();
      fd.set("file", f);
      fd.set("course", course);
      if (files.length === 1 && title) fd.set("title", title);
      const r = await fetch("/api/admin/materials", { method: "POST", body: fd });
      const j = await r.json().catch(() => ({ error: `HTTP ${r.status}` }));
      setLog((l) => [...l, j.error ? `${f.name}: ${j.error}` : `${f.name}: ${j.pages} ${t("صفحة", "pages")}${j.scanned ? t("— يبدو ممسوحًا ضوئيًا (يحتاج OCR)", "— looks scanned (needs OCR)") : ""}`]);
    }
    setBusy(false);
    setFiles([]);
    router.refresh();
  };
  return (
    <section className="card space-y-2">
      <h2 className="font-bold">{t("رفع منهج", "Upload material")}</h2>
      <div><label className="label">{t("رمز المقرر", "Course code")}</label><input list="courses" className="input" value={course} onChange={(e) => setCourse(e.target.value.toUpperCase())} dir="ltr" /><datalist id="courses">{courses.map((c) => <option key={c} value={c} />)}</datalist></div>
      <div><label className="label">{t("العنوان (اختياري)", "Title (optional)")}</label><input className="input" value={title} onChange={(e) => setTitle(e.target.value)} /></div>
      <label className="block rounded-xl border border-dashed border-line p-4 text-center text-sm cursor-pointer hover:border-brand">
         {files.length ? files.map((f) => f.name).join("، ") : t("اختر ملفات PDF أو PPTX أو TXT", "Choose PDF, PPTX or TXT files")}
        <input type="file" multiple accept=".pdf,.pptx,.txt,.md" className="sr-only" onChange={(e) => setFiles([...(e.target.files || [])])} />
      </label>
      <button disabled={!files.length || !course || busy} onClick={upload} className="btn-primary w-full">{busy ? t("جارٍ الفهرسة…", "Indexing…") : t("رفع وفهرسة", "Upload & index")}</button>
      {log.length > 0 && <ul className="text-xs space-y-0.5">{log.map((l, i) => <li key={i}>{l}</li>)}</ul>}
    </section>
  );
}

export function DeleteMaterial({ id }: { id: number }) {
  const router = useRouter();
  const t = useT();
  return <button className="text-xs text-red-600" onClick={async () => { if (confirm(t("حذف الملف وصفحاته؟", "Delete file and pages?"))) { await fetch(`/api/admin/materials?id=${id}`, { method: "DELETE" }); router.refresh(); } }}>{t("حذف", "Delete")}</button>;
}

export function TestSearch() {
  const t = useT();
  const [qv, setQ] = useState("normalization");
  const [res, setRes] = useState<any[]>([]);
  return (
    <section className="card">
      <h2 className="font-bold mb-2">{t("اختبار البحث", "Test retrieval")}</h2>
      <form className="flex gap-2" onSubmit={async (e) => { e.preventDefault(); const r = await fetch(`/api/admin/materials?q=${encodeURIComponent(qv)}`); setRes(await r.json()); }}>
        <input className="input" value={qv} onChange={(e) => setQ(e.target.value)} /><button className="btn-ghost">{t("بحث", "Go")}</button>
      </form>
      <ul className="mt-2 space-y-2 text-xs">{res.map((r, i) => <li key={i} className="rounded bg-paper p-2"><b>{r.course_code} · {r.title} · p.{r.page_no}</b><div className="line-clamp-3">{r.content}</div></li>)}</ul>
    </section>
  );
}
