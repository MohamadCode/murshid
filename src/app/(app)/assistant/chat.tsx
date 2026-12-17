"use client";
import { useEffect, useRef, useState } from "react";
import { useLang, useT } from "@/components/providers";
import { Markdown } from "@/components/markdown";
import { ResultCards } from "@/components/cards";
import { Boundary, reportClientError } from "@/components/boundary";
import { Icon } from "@/components/icons";

type Msg = { role: "user" | "assistant"; content: string; cards?: any[]; tools?: string[] };

const TOOL_LABEL: Record<string, [string, string]> = {
  get_student_profile: ["قراءة ملفك الأكاديمي", "Reading your profile"],
  recommend_courses: ["اقتراح المقررات", "Recommending courses"],
  academic_risk_and_plan: ["حساب مؤشر الخطر وخطة التخرج", "Risk & graduation plan"],
  gpa_what_if: ["حساب المعدل", "GPA calculator"],
  build_schedule: ["بناء جدول بدون تعارض", "Building a timetable"],
  find_campus_location: ["البحث في خريطة الحرم", "Searching the campus map"],
  search_library: ["البحث في المكتبة الرقمية", "Searching the library"],
  reserve_book: ["حجز الكتاب", "Reserving the book"],
  match_scholarships: ["مطابقة المنح", "Matching scholarships"],
  match_opportunities: ["مطابقة فرص التدريب", "Matching opportunities"],
  career_roadmap: ["تحليل الجاهزية المهنية", "Career readiness"],
  search_course_materials: ["البحث في المواد الدراسية", "Searching course material"],
  book_appointment: ["حجز موعد", "Booking an appointment"],
  deadlines_and_events: ["المواعيد والفعاليات", "Deadlines & events"],
  find_study_partners: ["إيجاد زملاء مذاكرة", "Finding study partners"],
  request_accommodation: ["طلب تسهيلات", "Accommodation request"],
};

const SUGGEST: [string, string][] = [
  ["ما المواد التي تنصحني بتسجيلها الفصل القادم؟", "Which courses should I take next term?"],
  ["ابنِ لي جدولًا بدون تعارض للمواد المقترحة لي الفصل القادم، وبدون محاضرات يوم الخميس", "Build a clash-free timetable for my recommended courses next term, with no Thursday classes"],
  ["وين مكتب القبول والتسجيل؟ أنا في مبنى A2", "Where is the registrar office? I'm in A2"],
  ["هل أنا معرّضة للتعثر؟ وكم أحتاج لرفع معدلي إلى 2.75؟", "Am I at academic risk? What do I need to reach a 2.75 GPA?"],
  ["اشرح لي التطبيع Normalization في قواعد البيانات من المنهج", "Explain normalization from the CS350 material"],
  ["ما المنح التي أستحقها؟", "Which scholarships am I eligible for?"],
  ["أبحث عن تدريب تعاوني في تحليل البيانات", "Find a data analytics co-op"],
  ["أحس بضغط كبير بسبب الاختبارات", "I feel very stressed about exams"],
];

export function ChatClient({ initial }: { initial?: string }) {
  const t = useT();
  const lang = useLang();
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [input, setInput] = useState(initial || "");
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const [listening, setListening] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  const first = useRef(true);
  useEffect(() => {
    // لا نُمرِّر الصفحة عند أول رسم، حتى لا يختفي عنوان الصفحة خلف الشريط العلوي.
    if (first.current) { first.current = false; return; }
    try {
      end.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    } catch {
      /* scrolling is cosmetic */
    }
  }, [msgs, busy, status]);
  // Catch anything that escapes the component tree (async handlers, extensions).
  useEffect(() => {
    const onErr = (e: ErrorEvent) => reportClientError("window.onerror", e.error || new Error(e.message));
    const onRej = (e: PromiseRejectionEvent) => reportClientError("unhandledrejection", e.reason);
    window.addEventListener("error", onErr);
    window.addEventListener("unhandledrejection", onRej);
    return () => {
      window.removeEventListener("error", onErr);
      window.removeEventListener("unhandledrejection", onRej);
    };
  }, []);

  const send = async (text: string) => {
    if (!text.trim() || busy) return;
    const next: Msg[] = [...msgs, { role: "user", content: text }];
    setMsgs(next);
    setInput("");
    setBusy(true);
    setStatus(t("مُرشد يفكر…", "Murshid is thinking…"));

    const done = (m: Msg) => { setMsgs([...next, m]); setBusy(false); setStatus(""); };
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 75_000);

    try {
      const r = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/x-ndjson" },
        body: JSON.stringify({ messages: next.map((m) => ({ role: m.role, content: m.content })) }),
        signal: ctrl.signal,
        cache: "no-store",
      });

      if (!r.ok) {
        const detail = r.status === 504 || r.status === 408
          ? t("انتهت مهلة الطلب على الخادم. جرّب سؤالًا أقصر أو أعد المحاولة.", "The server timed out. Try a shorter question.")
          : r.status === 401 || r.status === 403
          ? t("انتهت جلستك. أعد تسجيل الدخول.", "Your session expired. Please sign in again.")
          : `${t("خطأ من الخادم", "Server error")} (${r.status})`;
        return done({ role: "assistant", content: `${detail}` });
      }

      // Newline-delimited JSON stream (falls back to a plain JSON body).
      const reader = r.body?.getReader();
      if (!reader) {
        const j = await r.json().catch(() => null as any);
        return done({ role: "assistant", content: j?.reply || `${t("رد غير مفهوم من الخادم.", "Unreadable server response.")}`, cards: j?.cards, tools: j?.tools });
      }
      const dec = new TextDecoder();
      let buf = "";
      let final: any = null;
      let raw = "";
      for (;;) {
        const { value, done: fin } = await reader.read();
        if (fin) break;
        const chunk = dec.decode(value, { stream: true });
        raw += chunk;
        buf += chunk;
        let nl: number;
        while ((nl = buf.indexOf("\n")) >= 0) {
          const line = buf.slice(0, nl).trim();
          buf = buf.slice(nl + 1);
          if (!line) continue;
          let ev: any;
          try { ev = JSON.parse(line); } catch { continue; }
          if (ev.type === "tool") {
            const lbl = TOOL_LABEL[ev.name];
            setStatus(`${lbl ? t(lbl[0], lbl[1]) : ev.name}…`);
          } else if (ev.type === "thinking") {
            setStatus(t("مُرشد يفكر…", "Murshid is thinking…"));
          } else if (ev.type === "done") {
            final = ev;
          }
        }
      }
      if (!final && buf.trim()) { try { final = JSON.parse(buf.trim()); } catch {} }
      if (!final && raw.trim()) { try { final = JSON.parse(raw.trim()); } catch {} }

      if (!final) {
        return done({ role: "assistant", content: `${t("انقطع الرد قبل اكتماله. أعد المحاولة بسؤال أقصر.", "The reply was cut off. Try again with a shorter question.")}` });
      }
      done({
        role: "assistant",
        content: String(final.reply || final.error || "…"),
        cards: Array.isArray(final.cards) ? final.cards : [],
        tools: Array.isArray(final.tools) ? final.tools : [],
      });
    } catch (e) {
      const err = e as Error;
      const aborted = err?.name === "AbortError";
      done({
        role: "assistant",
        content: `${aborted
          ? t("استغرق الرد وقتًا أطول من اللازم. جرّب سؤالًا أقصر.", "The reply took too long. Try a shorter question.")
          : `${t("انقطع الاتصال بالخادم أثناء انتظار الرد.", "The connection dropped while waiting.")} (${err?.message || "network error"})`}`,
      });
    } finally {
      clearTimeout(timer);
    }
  };

  const voice = () => {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) return alertMsg();
    const rec = new SR();
    rec.lang = lang === "ar" ? "ar-SA" : "en-US";
    rec.onresult = (e: any) => setInput(e.results[0][0].transcript);
    rec.onend = () => setListening(false);
    setListening(true);
    rec.start();
  };
  const alertMsg = () => setMsgs((m) => [...m, { role: "assistant", content: t("المتصفح لا يدعم الإدخال الصوتي. جرّب Chrome.", "Voice input is not supported in this browser. Try Chrome.") }]);
  const speak = (text: string) => {
    try {
      if (typeof speechSynthesis === "undefined") return;
      const u = new SpeechSynthesisUtterance(text.replace(/[*_#|`]/g, ""));
      u.lang = lang === "ar" ? "ar-SA" : "en-US";
      speechSynthesis.cancel();
      speechSynthesis.speak(u);
    } catch {
      /* voice output is optional */
    }
  };

  return (
    <div className="card !p-0 flex flex-col h-[calc(100vh-230px)] min-h-[480px]">
      <div className="flex-1 overflow-y-auto p-4 space-y-4" aria-live="polite">
        {msgs.length === 0 && (
          <div>
            <div className="text-sm text-muted mb-3">{t("جرّب أحد هذه الأسئلة:", "Try one of these:")}</div>
            <div className="grid gap-2 sm:grid-cols-2">
              {SUGGEST.map(([ar, en]) => (
                <button key={ar} onClick={() => send(t(ar, en))} className="rounded-xl border border-line bg-paper p-3 text-start text-sm hover:border-brand">{t(ar, en)}</button>
              ))}
            </div>
          </div>
        )}
        {msgs.map((m, i) => (
          <Boundary
            key={i}
            label={`msg#${i}`}
            fallback={<div className="whitespace-pre-wrap rounded-xl border border-line bg-paper p-3 text-sm leading-7">{m.content}</div>}
          >
          <div className={m.role === "user" ? "flex justify-end" : ""}>
            <div className={m.role === "user" ? "max-w-[85%] rounded-2xl bg-ink px-4 py-2 text-sm text-paper" : "max-w-[95%]"}>
              {m.role === "user" ? m.content : (
                <div className="flex gap-2">
                  <span className="mt-1 grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-brand text-sm font-bold text-on-fill">م</span>
                  <div className="min-w-0 flex-1">
                    <Boundary label="markdown" fallback={<div className="whitespace-pre-wrap text-sm leading-7">{m.content}</div>}>
                      <Markdown text={m.content} />
                    </Boundary>
                    {Array.isArray(m.cards) && m.cards.length > 0 && (
                      <Boundary label="cards"><ResultCards cards={m.cards} /></Boundary>
                    )}
                    <div className="mt-1 flex items-center gap-2 text-[11px] text-muted">
                      <button onClick={() => speak(m.content)} aria-label={t("استمع", "Listen")}><Icon name="speaker" size={14} /></button>
                      {Array.isArray(m.tools) && m.tools.length > 0 && <span> {m.tools.join(" · ")}</span>}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
          </Boundary>
        ))}
        {busy && <div className="text-sm text-muted animate-pulse">{status || t("مُرشد يفكر ويستدعي الخدمات…", "Murshid is thinking…")}</div>}
        <div ref={end} />
      </div>
      <form onSubmit={(e) => { e.preventDefault(); send(input); }} className="flex gap-2 border-t border-line p-3">
        <button type="button" onClick={voice} className={`btn-ghost ${listening ? "!border-brand text-brand" : ""}`} aria-label={t("إدخال صوتي", "Voice input")}><Icon name="mic" size={16} /></button>
        <input className="input" value={input} onChange={(e) => setInput(e.target.value)} placeholder={t("اكتب سؤالك…", "Type your question…")} aria-label={t("السؤال", "Question")} />
        <button disabled={busy || !input.trim()} className="btn-primary">{t("إرسال", "Send")}</button>
      </form>
    </div>
  );
}
