"use client";
import { useState } from "react";
import { useLang, useT } from "@/components/providers";
import { StreamChat, streamPost } from "@/components/stream-chat";
import { Markdown } from "@/components/markdown";
import { Badge } from "@/components/ui";

// Inline (visual) mode: Claude reads the PDF directly — keep under Vercel's 4.5MB body limit and Claude's 100-page PDF limit
const MAX_INLINE = 3 * 1024 * 1024;
const MAX_INLINE_PAGES = 100;

export function StudyClient({ courses, myCourses }: { courses: any[]; myCourses: string[] }) {
  const t = useT();
  const lang = useLang();
  const [source, setSource] = useState<"course" | "file">("course");
  const [course, setCourse] = useState(courses.find((c) => myCourses.includes(c.course_code))?.course_code || courses[0]?.course_code || "");
  const [file, setFile] = useState<{ name: string; b64?: string; indexed?: string; pages?: number } | null>(null);
  const [level, setLevel] = useState("simple");
  const [socratic, setSocratic] = useState(false);
  const [tab, setTab] = useState<"chat" | "summary" | "quiz" | "cards">("chat");
  const [topic, setTopic] = useState("");
  const [summary, setSummary] = useState("");
  const [quiz, setQuiz] = useState<any>(null);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [cards, setCards] = useState<any[]>([]);
  const [flip, setFlip] = useState<Record<number, boolean>>({});
  const [busy, setBusy] = useState("");

  const onFile = async (f: File) => {
    let inline = f.size <= MAX_INLINE && f.type === "application/pdf";
    if (inline) {
      const cf = new FormData();
      cf.set("file", f);
      cf.set("mode", "count");
      const c = await fetch("/api/study/upload", { method: "POST", body: cf }).then((r) => r.json()).catch(() => ({ pages: 0 }));
      inline = c.pages > 0 && c.pages <= MAX_INLINE_PAGES;
    }
    if (inline) {
      const buf = await f.arrayBuffer();
      let bin = "";
      const bytes = new Uint8Array(buf);
      for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
      setFile({ name: f.name, b64: btoa(bin) });
    } else {
      setBusy("upload");
      const fd = new FormData();
      fd.set("file", f);
      const r = await fetch("/api/study/upload", { method: "POST", body: fd });
      const j = await r.json();
      setFile({ name: f.name, indexed: j.course, pages: j.pages });
      setBusy("");
    }
  };

  const effSource = source === "file" && file?.indexed ? "course" : source;
  const effCourse = source === "file" && file?.indexed ? file.indexed : course;
  const body = { source: effSource, course: effCourse, level, socratic, fileBase64: source === "file" ? file?.b64 : undefined, fileName: file?.name };
  const ready = source === "course" ? !!course : !!file;

  const runJson = async (mode: "quiz" | "flashcards") => {
    setBusy(mode);
    const r = await fetch("/api/study", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...body, mode, messages: [{ role: "user", content: topic || t("المفاهيم الأساسية", "key concepts") }] }) });
    const j = await r.json();
    if (mode === "quiz") { setQuiz(j); setAnswers({}); } else { setCards(j.cards || []); setFlip({}); }
    setBusy("");
  };
  const score = quiz?.questions ? quiz.questions.filter((q: any, i: number) => answers[i] === q.answer).length : 0;

  return (
    <div className="grid gap-4 lg:grid-cols-4">
      <aside className="card space-y-3 h-fit">
        <div className="flex rounded-xl bg-gray-100 p-1 text-sm" role="tablist">
          <button role="tab" aria-selected={source === "course"} onClick={() => setSource("course")} className={`flex-1 rounded-lg py-1.5 ${source === "course" ? "bg-surface shadow font-bold" : ""}`}>{t("مناهج المقرر", "Course material")}</button>
          <button role="tab" aria-selected={source === "file"} onClick={() => setSource("file")} className={`flex-1 rounded-lg py-1.5 ${source === "file" ? "bg-surface shadow font-bold" : ""}`}>{t("ملفي", "My file")}</button>
        </div>
        {source === "course" ? (
          <div>
            <label className="label">{t("المقرر", "Course")}</label>
            <select className="input" value={course} onChange={(e) => setCourse(e.target.value)}>
              {courses.map((c) => <option key={c.course_code} value={c.course_code}>{c.course_code.startsWith("MY-") ? t("ملفاتي", "My files") : c.course_code} – {lang === "ar" ? c.name_ar : c.name_en} ({c.pages} {t("ص", "p")})</option>)}
            </select>
            {!courses.length && <p className="text-xs text-muted mt-1">{t("لم تُرفع مناهج بعد (من حساب المدير).", "No materials uploaded yet (admin).")}</p>}
          </div>
        ) : (
          <div>
            <label className="block rounded-xl border border-dashed border-line p-4 text-center text-sm cursor-pointer hover:border-brand">
              {busy === "upload" ? t("جارٍ الفهرسة…", "Indexing…") : file ? `${file.name}` : `${t("ارفع شرائح المحاضرة (PDF أو PPTX)", "Upload lecture slides (PDF/PPTX)")}`}
              <input type="file" accept=".pdf,.pptx" className="sr-only" onChange={(e) => e.target.files?.[0] && onFile(e.target.files[0])} />
            </label>
            {file && <p className="mt-1 text-[11px] text-muted">{file.b64 ? t("وضع مرئي: تُقرأ النصوص والرسومات والمعادلات.", "Visual mode: text, diagrams and equations are read.") : t(` فُهرس ${file.pages} صفحة (وضع نصي للملفات الكبيرة).`, ` Indexed ${file.pages} pages (text mode for large files).`)}</p>}
          </div>
        )}
        <div>
          <label className="label">{t("مستوى الشرح", "Explanation level")}</label>
          <select className="input" value={level} onChange={(e) => setLevel(e.target.value)}>
            <option value="simple">{t("مبسّط جدًا", "Very simple")}</option><option value="medium">{t("متوسط", "Intermediate")}</option><option value="advanced">{t("متقدم", "Advanced")}</option>
          </select>
        </div>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={socratic} onChange={(e) => setSocratic(e.target.checked)} /> {t("وضع المعلم السقراطي (تلميحات بدل الحل)", "Socratic mode (hints, not answers)")}</label>
        <div className="rounded-lg bg-paper p-2 text-[11px] text-muted">{t("جرّب: «اشرح الشريحة ٧ كأني مبتدئ» أو «ما الفرق بين 2NF و 3NF؟»", "Try: “Explain slide 7 like I'm a beginner”")}</div>
      </aside>

      <section className="lg:col-span-3 space-y-3">
        <div className="flex flex-wrap gap-1" role="tablist">
          {([["chat", t("اشرح لي", "Explain")], ["summary", t("ملخص", "Summary")], ["quiz", t("اختبرني", "Quiz me")], ["cards", t("بطاقات مراجعة", "Flashcards")]] as const).map(([k, l]) => (
            <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={tab === k ? "btn-dark" : "btn-ghost"}>{l}</button>
          ))}
        </div>
        {!ready ? <div className="card text-sm text-muted">{t("اختر مقررًا أو ارفع ملفًا للبدء.", "Pick a course or upload a file to start.")}</div> : tab === "chat" ? (
          <StreamChat key={`${effSource}-${effCourse}-${file?.name}-${level}-${socratic}`} endpoint="/api/study" extra={{ ...body, mode: "explain" }} height="h-[480px]"
            intro={t("أهلًا! اسألني عن أي جزء من المنهج أو الشرائح، وسأشرحه لك خطوة بخطوة مع ذكر رقم الصفحة", "Hi! Ask me about any part of the material and I'll explain it step by step with page numbers")}
            suggestions={source === "file" ? [t("اشرح الفكرة الرئيسية لهذه المحاضرة", "Explain the main idea of this lecture"), t("اشرح الشريحة ٣ بالتفصيل", "Explain slide 3 in detail"), t("اشرح الرسم البياني الموجود في الشرائح", "Explain the diagram in the slides")] : [t("اشرح التطبيع Normalization بمثال", "Explain normalization with an example"), t("ما الفرق بين INNER JOIN و LEFT JOIN؟", "INNER vs LEFT JOIN?"), t("اشرح الصفحة ٢", "Explain page 2")]}
          />
        ) : (
          <div className="card space-y-3">
            <div className="flex gap-2">
              <input className="input" value={topic} onChange={(e) => setTopic(e.target.value)} placeholder={t("الموضوع أو الفصل (اختياري)", "Topic or chapter (optional)")} />
              {tab === "summary" && <button disabled={!!busy} onClick={async () => { setBusy("sum"); await streamPost("/api/study", { ...body, mode: "summary", messages: [{ role: "user", content: topic || t("لخّص المادة", "Summarize the material") }] }, setSummary); setBusy(""); }} className="btn-primary whitespace-nowrap">{busy ? "…" : t("لخّص", "Summarize")}</button>}
              {tab === "quiz" && <button disabled={!!busy} onClick={() => runJson("quiz")} className="btn-primary whitespace-nowrap">{busy ? "…" : t("أنشئ اختبارًا", "Generate quiz")}</button>}
              {tab === "cards" && <button disabled={!!busy} onClick={() => runJson("flashcards")} className="btn-primary whitespace-nowrap">{busy ? "…" : t("أنشئ البطاقات", "Generate cards")}</button>}
            </div>
            {tab === "summary" && summary && <div className="rounded-xl bg-paper p-4"><Markdown text={summary} /><button onClick={() => window.print()} className="btn-ghost mt-2 no-print">{t("طباعة", "Print")}</button></div>}
            {tab === "quiz" && quiz?.questions && (
              <div className="space-y-4">
                {quiz.demo && <Badge tone="amber">{t("مثال تجريبي", "Demo sample")}</Badge>}
                {quiz.questions.map((qq: any, i: number) => (
                  <fieldset key={i} className="rounded-xl border border-line p-3">
                    <legend className="px-1 font-semibold text-sm">{i + 1}. {qq.q}</legend>
                    <div className="grid gap-1 sm:grid-cols-2">
                      {qq.options.map((o: string, j: number) => {
                        const chosen = answers[i] === j;
                        const show = answers[i] !== undefined;
                        const cls = show ? (j === qq.answer ? "border-green-500 bg-green-50" : chosen ? "border-red-500 bg-red-50" : "border-line") : "border-line hover:border-brand";
                        return <button key={j} disabled={show} onClick={() => setAnswers({ ...answers, [i]: j })} className={`rounded-lg border p-2 text-start text-sm ${cls}`}>{o}</button>;
                      })}
                    </div>
                    {answers[i] !== undefined && <p className="mt-2 text-xs text-muted"> {qq.explain}</p>}
                  </fieldset>
                ))}
                {Object.keys(answers).length === quiz.questions.length && <div className="rounded-xl bg-brand-soft p-3 font-bold">{t(`نتيجتك: ${score} من ${quiz.questions.length}`, `Score: ${score}/${quiz.questions.length}`)} {score === quiz.questions.length ? "" : score >= quiz.questions.length / 2 ? "" : t("— راجع الأجزاء التي أخطأت فيها مع «اشرح لي»", "— review the missed parts")}</div>}
              </div>
            )}
            {tab === "cards" && cards.length > 0 && (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {cards.map((c, i) => (
                  <button key={i} onClick={() => setFlip({ ...flip, [i]: !flip[i] })} className={`min-h-32 rounded-2xl border p-4 text-center transition ${flip[i] ? "bg-ink text-paper" : "bg-surface border-line hover:border-brand"}`} aria-label={t("اقلب البطاقة", "Flip card")}>
                    <div className="text-[10px] opacity-60 mb-1">{flip[i] ? t("الإجابة", "Answer") : t("السؤال", "Question")} · {i + 1}</div>
                    <div className="text-sm font-semibold">{flip[i] ? c.back : c.front}</div>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
