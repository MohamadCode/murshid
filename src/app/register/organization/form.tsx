"use client";
import { useState } from "react";
import Link from "next/link";
import { useLang, useT } from "@/components/providers";
import { CodeStep, post } from "@/components/auth-ui";

type Size = { id: string; ar: string; en: string; hint_ar: string };

export function OrgForm({ sizes }: { sizes: Size[] }) {
  const t = useT();
  const lang = useLang();
  const [f, setF] = useState({
    email: "", org_name: "", cr_number: "", size_class: "", sector: "", city: "",
    website: "", contact_name: "", contact_phone: "", accept_terms: false,
  });
  const set = (k: string, v: unknown) => setF((s) => ({ ...s, [k]: v }));
  const [sent, setSent] = useState(false);
  const [done, setDone] = useState(false);
  const [devCode, setDevCode] = useState<string | null>(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (busy) return;
    setBusy(true); setErr("");
    const r = await post("/api/auth/request-code", { mode: "register-org", email: f.email, draft: f });
    setBusy(false);
    if (!r.ok) return setErr(r.error);
    setDevCode(r.data.devCode ?? null);
    setSent(true);
  };

  const verify = async (code: string) => {
    const r = await post("/api/auth/verify-code", { mode: "register", email: f.email, code });
    if (!r.ok) return r.error;
    setDone(true);
    return null;
  };

  if (done)
    return (
      <div className="card mt-6">
        <h2 className="text-lg font-bold">{t("استلمنا طلبكم", "Application received")}</h2>
        <p className="mt-2 text-sm">
          {t("سيراجع فريق المنصة بيانات المنشأة، وتصلكم رسالة على البريد عند الاعتماد. بعدها يمكنكم الدخول ونشر الفرص.", "Our team will review the details and email you once the account is approved."
          )}
        </p>
        <Link href="/login" className="btn-primary mt-4 inline-block">{t("العودة للرئيسية", "Back to sign in")}</Link>
      </div>
    );

  if (sent)
    return <CodeStep email={f.email} devCode={devCode} onVerify={verify} onBack={() => setSent(false)} onResend={submit} />;

  return (
    <form onSubmit={submit} className="mt-6 space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <F label={t("اسم المنشأة", "Organization name")} id="org">
          <input id="org" className="input" value={f.org_name} onChange={(e) => set("org_name", e.target.value)} />
        </F>
        <F label={t("البريد الرسمي", "Official email")} id="email">
          <input id="email" className="input" dir="ltr" type="email" inputMode="email"
            value={f.email} onChange={(e) => set("email", e.target.value)} />
        </F>
        <F label={t("السجل التجاري (اختياري)", "Commercial registration (optional)")} id="cr">
          <input id="cr" className="input" dir="ltr" inputMode="numeric" maxLength={10}
            value={f.cr_number} onChange={(e) => set("cr_number", e.target.value.replace(/\D/g, ""))} />
        </F>
        <F label={t("القطاع", "Sector")} id="sector">
          <input id="sector" className="input" value={f.sector} onChange={(e) => set("sector", e.target.value)}
            placeholder={t("تقنية، صحة، مالية…", "Tech, health, finance…")} />
        </F>
        <F label={t("المدينة", "City")} id="city">
          <input id="city" className="input" value={f.city} onChange={(e) => set("city", e.target.value)} />
        </F>
        <F label={t("الموقع الإلكتروني (اختياري)", "Website (optional)")} id="web">
          <input id="web" className="input" dir="ltr" value={f.website} onChange={(e) => set("website", e.target.value)} />
        </F>
        <F label={t("اسم مسؤول التواصل", "Contact person")} id="cname">
          <input id="cname" className="input" value={f.contact_name} onChange={(e) => set("contact_name", e.target.value)} />
        </F>
        <F label={t("جوال مسؤول التواصل", "Contact mobile")} id="cphone">
          <input id="cphone" className="input" dir="ltr" inputMode="tel"
            value={f.contact_phone} onChange={(e) => set("contact_phone", e.target.value)} placeholder="05XXXXXXXX" />
        </F>
      </div>

      <fieldset>
        <legend className="label">{t("حجم المنشأة (التصنيف الرسمي)", "Enterprise size (official classification)")}</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {sizes.map((s) => (
            <button key={s.id} type="button" onClick={() => set("size_class", s.id)}
              aria-pressed={f.size_class === s.id}
              className={`rounded-xl border p-3 text-start text-sm ${f.size_class === s.id ? "border-brand bg-paper" : "border-line"}`}>
              <div className="font-bold">{lang === "ar" ? s.ar : s.en}</div>
              <div className="mt-0.5 text-xs text-muted">{s.hint_ar}</div>
            </button>
          ))}
        </div>
        <p className="mt-1 text-xs text-muted">
          {t("يُحتسب التصنيف بأحد المعيارين: عدد الموظفين أو الإيرادات.", "Classified by either criterion: headcount or revenue.")}
        </p>
      </fieldset>

      <label className="flex cursor-pointer items-start gap-2 rounded-xl border border-line bg-paper p-3 text-sm">
        <input type="checkbox" className="mt-1 h-4 w-4 accent-[var(--brand)]"
          checked={f.accept_terms} onChange={(e) => set("accept_terms", e.target.checked)} />
        <span>
          {t("أقرّ بصحة البيانات وأوافق على الشروط و", "I confirm these details and accept the terms and")}
          <Link href="/privacy" className="text-brand underline" target="_blank">{t("سياسة الخصوصية", "privacy policy")}</Link>
          <span className="text-red-600"> *</span>
        </span>
      </label>

      {err && <div role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{err}</div>}
      <button disabled={busy} className="btn-primary w-full !py-2.5">
        {busy ? "…" : t("إرسال الطلب", "Submit application")}
      </button>
    </form>
  );
}

function F({ label, id, children }: { label: string; id: string; children: React.ReactNode }) {
  return (<div><label className="label" htmlFor={id}>{label}</label>{children}</div>);
}
