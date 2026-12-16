"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useT } from "@/components/providers";
import { Badge } from "@/components/ui";

const post = (body: unknown) => fetch("/api/connect", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).then((r) => r.json());
const SLOT: Record<string, [string, string]> = {
  "SUN-AM": ["الأحد صباحًا", "Sun AM"], "SUN-PM": ["الأحد مساءً", "Sun PM"], "MON-AM": ["الاثنين صباحًا", "Mon AM"], "MON-PM": ["الاثنين مساءً", "Mon PM"],
  "TUE-AM": ["الثلاثاء صباحًا", "Tue AM"], "TUE-PM": ["الثلاثاء مساءً", "Tue PM"], "WED-AM": ["الأربعاء صباحًا", "Wed AM"], "WED-PM": ["الأربعاء مساءً", "Wed PM"],
  "THU-AM": ["الخميس صباحًا", "Thu AM"], "THU-PM": ["الخميس مساءً", "Thu PM"],
};

export function CoursePicker({ courses, value }: { courses: string[]; value?: string }) {
  const router = useRouter();
  return <select className="input !w-auto !py-1" value={value} onChange={(e) => router.push(`/connect?course=${e.target.value}`)} aria-label="course">{courses.map((c) => <option key={c}>{c}</option>)}</select>;
}

export function PartnerList({ course, partners }: { course?: string; partners: any[] }) {
  const t = useT();
  const router = useRouter();
  const [sel, setSel] = useState<number[]>([]);
  const [res, setRes] = useState<any>(null);
  const common = partners.filter((p) => sel.includes(p.id)).map((p) => p.common as string[]);
  const slot = common.length ? common.reduce((a, b) => a.filter((x) => b.includes(x)))[0] || common[0][0] : "";
  if (!partners.length) return <p className="text-sm text-muted">{t("لا يوجد زملاء متاحون لهذا المقرر.", "No partners for this course.")}</p>;
  return (
    <div>
      <ul className="divide-y divide-line">
        {partners.map((p) => (
          <li key={p.id} className="flex items-center gap-3 py-2 text-sm">
            <input type="checkbox" checked={sel.includes(p.id)} onChange={(e) => setSel(e.target.checked ? [...sel, p.id] : sel.filter((x) => x !== p.id))} aria-label={p.name} />
            <div className="flex-1"><b>{p.name}</b> <span className="text-xs text-muted">L{p.level} · {p.style}</span><div className="text-xs">{t("أوقات فراغ مشتركة:", "Shared free time:")} {p.common.length ? p.common.map((c: string) => t(...(SLOT[c] || [c, c]))).join("، ") : "—"}</div></div>
            <Badge tone={p.score >= 60 ? "green" : "amber"}>{p.score}%</Badge>
          </li>
        ))}
      </ul>
      <button disabled={!sel.length || !!res} onClick={async () => { const r = await post({ action: "group", course_code: course, members: sel, slot: slot ? t(...(SLOT[slot] || [slot, slot])) : "" }); setRes(r); router.refresh(); }} className="btn-primary mt-3">
        {res ? `${t("أُنشئت المجموعة", "Group created")} ${res.room ? `·  ${res.room.code}-${res.room.room_no}` : ""}` : `${t(`كوّن مجموعة (${sel.length})`, `Create group (${sel.length})`)}`}
      </button>
    </div>
  );
}

export function TutorButton({ to, course, label }: { to: number; course?: string; label?: string }) {
  const t = useT();
  const [sent, setSent] = useState(false);
  return (
    <button disabled={sent} onClick={async () => { await post({ action: "message", to, tutor: !!course, body: course ? `مرحبًا! هل يمكنك مساعدتي في ${course}؟` : "مرحبًا! رأيت أننا متوافقان كزملاء سكن، هل نتواصل؟" }); setSent(true); }} className="btn-ghost !py-0.5 !px-2 text-xs mt-1">
      {sent ? "" : label || t("اطلب مساعدة", "Ask for help")}
    </button>
  );
}

export function JoinGroup({ id }: { id: number }) {
  const t = useT();
  const router = useRouter();
  return <button className="text-xs text-brand" onClick={async () => { await post({ action: "join", group_id: id }); router.refresh(); }}>{t("انضم", "Join")}</button>;
}

export function RoommatePrefs({ seeking, prefs }: { seeking: boolean; prefs: any }) {
  const t = useT();
  const router = useRouter();
  const [s, setS] = useState(seeking);
  const [p, setP] = useState({ sleep: "early", clean: 3, quiet: 3, guests: 3, hobbies: [] as string[], ...prefs });
  const hobbies = ["قراءة", "رياضة", "ألعاب", "طبخ", "برمجة", "تصوير"];
  const rng = (k: "clean" | "quiet" | "guests", label: string) => (
    <div><label className="label">{label}: {p[k]}</label><input type="range" min={1} max={5} value={p[k]} onChange={(e) => setP({ ...p, [k]: Number(e.target.value) })} className="w-full accent-[var(--color-brand)]" /></div>
  );
  return (
    <section className="card space-y-2">
      <h2 className="font-bold">{t("تفضيلات السكن", "Housing preferences")}</h2>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={s} onChange={(e) => setS(e.target.checked)} /> {t("أبحث عن زميل سكن", "Looking for a roommate")}</label>
      <div><label className="label">{t("النوم", "Sleep")}</label><select className="input" value={p.sleep} onChange={(e) => setP({ ...p, sleep: e.target.value })}><option value="early">{t("مبكر", "Early")}</option><option value="late">{t("متأخر", "Late")}</option></select></div>
      {rng("clean", t("أهمية النظافة", "Tidiness"))}
      {rng("quiet", t("أهمية الهدوء", "Quietness"))}
      {rng("guests", t("استقبال الضيوف", "Guests"))}
      <div className="flex flex-wrap gap-1">{hobbies.map((h) => <button key={h} onClick={() => setP({ ...p, hobbies: p.hobbies.includes(h) ? p.hobbies.filter((x: string) => x !== h) : [...p.hobbies, h] })} className={`chip ${p.hobbies.includes(h) ? "bg-ink text-paper" : "bg-gray-100"}`}>{h}</button>)}</div>
      <button onClick={async () => { await post({ action: "roommate", seeking: s, prefs: p }); router.refresh(); }} className="btn-primary w-full">{t("حفظ وعرض المطابقات", "Save & match")}</button>
    </section>
  );
}
