"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useT } from "@/components/providers";
import { StreamChat } from "@/components/stream-chat";

const post = (body: unknown) => fetch("/api/career/goal", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

export function GoalPicker({ current, options }: { current: string; options: { k: string; label: string }[] }) {
  const router = useRouter();
  const t = useT();
  return (
    <select aria-label={t("الهدف المهني", "Career goal")} className="input" value={current} onChange={async (e) => { await post({ goal: e.target.value }); router.refresh(); }}>
      <option value="">—</option>
      {options.map((o) => <option key={o.k} value={o.k}>{o.label}</option>)}
    </select>
  );
}

export function SkillEditor({ skills, required }: { skills: string[]; required: string[] }) {
  const t = useT();
  const router = useRouter();
  const [add, setAdd] = useState("");
  const mine = new Set(skills.map((s) => s.toLowerCase()));
  return (
    <div>
      <ul className="space-y-1 text-sm">
        {required.map((r) => (
          <li key={r} className="flex items-center justify-between gap-2">
            <span>{mine.has(r.toLowerCase()) ? "" : ""} {r}</span>
            {!mine.has(r.toLowerCase()) && <button onClick={async () => { await post({ addSkill: r }); router.refresh(); }} className="text-xs text-brand">{t("أتقنها", "I have it")}</button>}
          </li>
        ))}
      </ul>
      <div className="mt-3 text-xs text-muted">{t("مهاراتي الأخرى:", "My other skills:")} {skills.filter((s) => !required.map((x) => x.toLowerCase()).includes(s.toLowerCase())).join("، ")}</div>
      <form className="mt-2 flex gap-1" onSubmit={async (e) => { e.preventDefault(); if (!add) return; await post({ addSkill: add }); setAdd(""); router.refresh(); }}>
        <input className="input !py-1" value={add} onChange={(e) => setAdd(e.target.value)} placeholder={t("أضف مهارة", "Add a skill")} />
        <button className="btn-ghost !py-1">+</button>
      </form>
    </div>
  );
}

export function Interview({ role }: { role: string }) {
  const t = useT();
  const [started, setStarted] = useState(false);
  if (!started) return <button onClick={() => setStarted(true)} className="btn-primary">{t(`ابدأ مقابلة لوظيفة ${role || "مبتدئ"}`, `Start a ${role || "junior"} interview`)}</button>;
  return <StreamChat endpoint="/api/career/interview" extra={{ role }} suggestions={[t("ابدأ المقابلة", "Start the interview")]} placeholder={t("اكتب إجابتك…", "Type your answer…")} />;
}
