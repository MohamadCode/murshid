"use client";
import { useEffect, useRef, useState } from "react";
import { useT } from "./providers";

export async function post(url: string, body: unknown): Promise<{ ok: true; data: any } | { ok: false; error: string }> {
  try {
    const r = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      cache: "no-store",
    });
    const data = await r.json().catch(() => ({}));
    if (!r.ok) return { ok: false, error: data?.error || `خطأ من الخادم (${r.status})` };
    return { ok: true, data };
  } catch (e) {
    return { ok: false, error: `انقطع الاتصال بالخادم. (${(e as Error).message})` };
  }
}

/** Six separate boxes: pasting a code fills them all, and the keyboard stays numeric on phones. */
export function CodeStep({
  email, devCode, onVerify, onBack, onResend,
}: {
  email: string;
  devCode?: string | null;
  onVerify: (code: string) => Promise<string | null>;
  onBack: () => void;
  onResend: () => void;
}) {
  const t = useT();
  const [code, setCode] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [left, setLeft] = useState(45);
  const ref = useRef<HTMLInputElement>(null);

  useEffect(() => { ref.current?.focus(); }, []);
  useEffect(() => {
    if (left <= 0) return;
    const id = setTimeout(() => setLeft((s) => s - 1), 1000);
    return () => clearTimeout(id);
  }, [left]);

  const submit = async (value: string) => {
    if (busy) return;
    setBusy(true); setErr("");
    const problem = await onVerify(value);
    setBusy(false);
    if (problem) { setErr(problem); setCode(""); ref.current?.focus(); }
  };

  const onChange = (v: string) => {
    const digits = v.replace(/\D/g, "").slice(0, 6);
    setCode(digits);
    if (digits.length === 6) submit(digits);
  };

  return (
    <div className="mt-6 space-y-4">
      <div className="rounded-xl border border-line bg-paper p-3 text-sm">
        {t("أرسلنا رمزًا من ٦ أرقام إلى", "We sent a 6-digit code to")}{" "}
        <b dir="ltr" className="inline-block">{email}</b>
        <button type="button" onClick={onBack} className="ms-2 text-xs text-brand underline">{t("تغيير", "change")}</button>
      </div>

      <div>
        <label className="label" htmlFor="code">{t("رمز التحقق", "Verification code")}</label>
        <div className="relative">
          <input
            id="code" ref={ref} className="input text-center !text-2xl !tracking-[0.6em]" dir="ltr"
            inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code}
            onChange={(e) => onChange(e.target.value)} placeholder="______"
            aria-describedby="code-help"
          />
        </div>
        <p id="code-help" className="mt-1 text-xs text-muted">
          {t("الرمز صالح لعشر دقائق، ولخمس محاولات.", "Valid for ten minutes and five attempts.")}
        </p>
      </div>

      {devCode && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900">
          {t("وضع التطوير (لا يوجد مزوّد بريد): الرمز هو", "Development mode (no mail provider): the code is")}{" "}
          <b dir="ltr">{devCode}</b>
        </div>
      )}
      {err && <div role="alert" className="text-sm text-red-600">{err}</div>}

      <button disabled={busy || code.length < 4} onClick={() => submit(code)} className="btn-primary w-full !py-2.5">
        {busy ? "…" : t("تأكيد", "Verify")}
      </button>

      <button
        type="button" disabled={left > 0}
        onClick={() => { setLeft(45); onResend(); }}
        className="w-full text-center text-sm text-muted disabled:opacity-50"
      >
        {left > 0 ? t(`إعادة الإرسال بعد ${left} ثانية`, `Resend in ${left}s`) : t("إعادة إرسال الرمز", "Resend code")}
      </button>
    </div>
  );
}
