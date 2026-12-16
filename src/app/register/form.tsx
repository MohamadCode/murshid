"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useLang, useT } from "@/components/providers";
import { CodeStep, post } from "@/components/auth-ui";

type Major = { code: string; name_ar: string; name_en: string };

const LEVELS = [1, 2, 3, 4, 5, 6, 7];

export function RegisterForm({ majors }: { majors: Major[] }) {
  const t = useT();
  const lang = useLang();
  const router = useRouter();
  const year = new Date().getFullYear();

  const [f, setF] = useState({
    email: "", name_ar: "", name_en: "", phone: "", student_no: "",
    major_code: majors[0]?.code || "", level: 1, gender: "F" as "M" | "F",
    enrolled_year: year, consent_wellbeing: false, accept_terms: false,
  });
  const set = (k: string, v: unknown) => setF((s) => ({ ...s, [k]: v }));

  const [sent, setSent] = useState(false);
  const [devCode, setDevCode] = useState<string | null>(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (busy) return;
    setBusy(true); setErr("");
    const r = await post("/api/auth/request-code", { mode: "register-student", email: f.email, draft: f });
    setBusy(false);
    if (!r.ok) return setErr(r.error);
    setDevCode(r.data.devCode ?? null);
    setSent(true);
  };

  const verify = async (code: string) => {
    const r = await post("/api/auth/verify-code", { mode: "register", email: f.email, code });
    if (!r.ok) return r.error;
    router.push(r.data.home || "/dashboard");
    router.refresh();
    return null;
  };

  if (sent)
    return <CodeStep email={f.email} devCode={devCode} onVerify={verify} onBack={() => setSent(false)} onResend={submit} />;

  return (
    <form onSubmit={submit} className="mt-6 space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t("البريد الجامعي", "University email")} id="email">
          <input id="email" className="input" dir="ltr" type="email" inputMode="email" autoComplete="email"
            value={f.email} onChange={(e) => set("email", e.target.value)} placeholder="name@murshid.edu" />
        </Field>
        <Field label={t("رقم الجوال", "Mobile number")} id="phone">
          <input id="phone" className="input" dir="ltr" inputMode="tel" autoComplete="tel"
            value={f.phone} onChange={(e) => set("phone", e.target.value)} placeholder="05XXXXXXXX" />
        </Field>
        <Field label={t("الاسم بالعربية", "Name in Arabic")} id="name_ar">
          <input id="name_ar" className="input" autoComplete="name"
            value={f.name_ar} onChange={(e) => set("name_ar", e.target.value)} />
        </Field>
        <Field label={t("الاسم بالإنجليزية (اختياري)", "Name in English (optional)")} id="name_en">
          <input id="name_en" className="input" dir="ltr"
            value={f.name_en} onChange={(e) => set("name_en", e.target.value)} />
        </Field>
        <Field label={t("الرقم الجامعي", "Student number")} id="student_no">
          <input id="student_no" className="input" dir="ltr" inputMode="numeric"
            value={f.student_no} onChange={(e) => set("student_no", e.target.value.replace(/\D/g, ""))} />
        </Field>
        <Field label={t("التخصص", "Major")} id="major">
          <select id="major" className="input" value={f.major_code} onChange={(e) => set("major_code", e.target.value)}>
            {majors.map((m) => (
              <option key={m.code} value={m.code}>{lang === "ar" ? m.name_ar : m.name_en}</option>
            ))}
          </select>
        </Field>
        <Field label={t("المستوى الدراسي", "Current level")} id="level">
          <select id="level" className="input" value={f.level} onChange={(e) => set("level", Number(e.target.value))}>
            {LEVELS.map((l) => (
              <option key={l} value={l}>{t(`المستوى ${l}`, `Level ${l}`)}</option>
            ))}
          </select>
        </Field>
        <Field label={t("سنة الالتحاق", "Year enrolled")} id="year">
          <input id="year" className="input" dir="ltr" inputMode="numeric" value={f.enrolled_year}
            onChange={(e) => set("enrolled_year", Number(e.target.value.replace(/\D/g, "")) || year)} />
        </Field>
      </div>

      <fieldset>
        <legend className="label">{t("الجنس", "Gender")}</legend>
        <div className="flex gap-2">
          {([["F", t("أنثى", "Female")], ["M", t("ذكر", "Male")]] as const).map(([v, labelText]) => (
            <button key={v} type="button" onClick={() => set("gender", v)}
              className={`btn-ghost flex-1 ${f.gender === v ? "!border-brand !text-brand" : ""}`}
              aria-pressed={f.gender === v}>
              {labelText}
            </button>
          ))}
        </div>
      </fieldset>

      <div className="space-y-2 rounded-xl border border-line bg-paper p-3">
        <Check checked={f.accept_terms} onChange={(v) => set("accept_terms", v)}>
          {t("أوافق على الشروط و", "I accept the terms and the")}
          <Link href="/privacy" className="text-brand underline" target="_blank">{t("سياسة الخصوصية", "privacy policy")}</Link>
          <span className="text-red-600"> *</span>
        </Check>
        <Check checked={f.consent_wellbeing} onChange={(v) => set("consent_wellbeing", v)}>
          {t("أوافق على مشاركة مؤشرات العافية مع مركز الإرشاد عند الحاجة (اختياري، ويمكن سحبه لاحقًا).", "Share my wellbeing signals with the counselling centre when needed (optional, revocable)."
          )}
        </Check>
      </div>

      {err && <div role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{err}</div>}

      <button disabled={busy} className="btn-primary w-full !py-2.5">
        {busy ? "…" : t("أرسل رمز التأكيد", "Send confirmation code")}
      </button>
    </form>
  );
}

function Field({ label, id, children }: { label: string; id: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="label" htmlFor={id}>{label}</label>
      {children}
    </div>
  );
}

function Check({ checked, onChange, children }: { checked: boolean; onChange: (v: boolean) => void; children: React.ReactNode }) {
  return (
    <label className="flex cursor-pointer items-start gap-2 text-sm">
      <input type="checkbox" className="mt-1 h-4 w-4 accent-[var(--brand)]" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span>{children}</span>
    </label>
  );
}
