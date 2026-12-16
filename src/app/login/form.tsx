"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useT } from "@/components/providers";
import { CodeStep, post } from "@/components/auth-ui";

type Mode = "password" | "code";

export function LoginForm() {
  const t = useT();
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("password");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [sent, setSent] = useState(false);
  const [devCode, setDevCode] = useState<string | null>(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const go = (home: string) => { router.push(home || "/dashboard"); router.refresh(); };

  const withPassword = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (busy || !email.trim() || !password) return;
    setBusy(true); setErr("");
    const r = await post("/api/auth/password", { email, password });
    setBusy(false);
    if (!r.ok) return setErr(r.error);
    go(r.data.home);
  };

  const askCode = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (busy || !email.trim()) return;
    setBusy(true); setErr("");
    const r = await post("/api/auth/request-code", { mode: "login", email });
    setBusy(false);
    if (!r.ok) return setErr(r.error);
    setDevCode(r.data.devCode ?? null);
    setSent(true);
  };

  const verify = async (code: string) => {
    const r = await post("/api/auth/verify-code", { mode: "login", email, code });
    if (!r.ok) return r.error;
    go(r.data.home);
    return null;
  };

  if (sent)
    return (
      <CodeStep
        email={email}
        devCode={devCode}
        onVerify={verify}
        onBack={() => { setSent(false); setDevCode(null); }}
        onResend={askCode}
      />
    );

  return (
    <div className="mt-6">
      {/* two ways in — a password, or a one-time code by email */}
      <div role="tablist" aria-label={t("طريقة الدخول", "Sign-in method")} className="mb-4 grid grid-cols-2 rounded-xl bg-sunken p-1">
        {([["password", t("كلمة المرور", "Password")], ["code", t("رمز عبر البريد", "Email code")]] as const).map(([m, label]) => (
          <button
            key={m} role="tab" aria-selected={mode === m} type="button"
            onClick={() => { setMode(m); setErr(""); }}
            className={`rounded-lg py-2 text-sm font-bold transition-colors ${
              mode === m ? "bg-surface text-ink shadow-e1" : "text-muted hover:text-ink"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <form onSubmit={mode === "password" ? withPassword : askCode} className="space-y-3">
        <div>
          <label className="label" htmlFor="email">{t("البريد الإلكتروني", "Email")}</label>
          <input
            id="email" className="input" dir="ltr" type="email" inputMode="email" autoComplete="email"
            value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@example.com"
          />
        </div>

        {mode === "password" && (
          <div>
            <label className="label" htmlFor="pw">{t("كلمة المرور", "Password")}</label>
            <div className="relative">
              <input
                id="pw" className="input pe-16" dir="ltr" type={show ? "text" : "password"} autoComplete="current-password"
                value={password} onChange={(e) => setPassword(e.target.value)}
              />
              <button
                type="button" onClick={() => setShow((v) => !v)}
                className="absolute inset-y-0 end-2 my-auto h-7 rounded-md px-2 text-2xs font-bold text-muted hover:bg-sunken"
                aria-label={show ? t("إخفاء", "Hide") : t("إظهار", "Show")}
              >
                {show ? t("إخفاء", "Hide") : t("إظهار", "Show")}
              </button>
            </div>
          </div>
        )}

        {mode === "code" && (
          <p className="text-xs leading-6 text-muted">
            {t("نرسل رمزًا من ٦ أرقام إلى بريدك، صالحًا لعشر دقائق. مناسب لمن أنشأ حسابه بالتسجيل الذاتي.", "We email a 6-digit code valid for ten minutes."
            )}
          </p>
        )}

        {err && <div role="alert" className="rounded-xl bg-bad-soft px-3 py-2 text-sm text-bad">{err}</div>}

        <button disabled={busy || !email.trim() || (mode === "password" && !password)} className="btn-primary w-full !py-2.5">
          {busy ? "…" : mode === "password" ? t("دخول", "Sign in") : t("أرسل الرمز", "Email me a code")}
        </button>
      </form>
    </div>
  );
}
