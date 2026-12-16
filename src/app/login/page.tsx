import Link from "next/link";
import { getT } from "@/lib/i18n";
import { LoginForm } from "./form";

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  const { t } = await getT();

  return (
    <div className="screen-min-h grid md:grid-cols-2">
      {/* ---- brand side: a lit panel, so the headline reads at full contrast ---- */}
      <div className="relative hidden flex-col justify-between overflow-hidden bg-panel p-10 text-white md:flex">
        <div aria-hidden className="pointer-events-none absolute inset-0"
          style={{ background: "radial-gradient(42rem 30rem at 80% 50%, rgba(226,89,15,0.55), transparent 65%), radial-gradient(30rem 24rem at 5% 100%, rgba(226,89,15,0.22), transparent 60%)" }} />
        <div aria-hidden className="pointer-events-none absolute inset-0 opacity-[0.05]"
          style={{ backgroundImage: "linear-gradient(white 1px, transparent 1px), linear-gradient(90deg, white 1px, transparent 1px)", backgroundSize: "44px 44px" }} />

        <div className="relative flex items-center gap-3">
          <span className="grid h-11 w-11 place-items-center rounded-[12px] bg-brand font-display text-xl font-bold text-on-fill shadow-[0_4px_20px_rgba(0,0,0,0.35)]">م</span>
          <span className="text-2xl font-bold tracking-tight text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.6)]">
            {t("مُرشد", "Murshid")}
          </span>
        </div>

        <div className="relative max-w-lg">
          {/* a solid, slightly tinted slab keeps the copy legible over any gradient */}
          <div className="rounded-2xl border border-white/15 p-7 shadow-[0_18px_50px_rgba(0,0,0,0.45)] backdrop-blur-sm" style={{ background: "rgba(88,35,4,0.72)" }}>
            <h1 className="text-balance font-display text-[2.4rem] font-bold leading-[1.18] text-white">
              {t("فَرق في رحلة الطالب", "A difference in the student journey")}
            </h1>
            <p className="mt-4 text-pretty text-[1.05rem] leading-9 text-white/90">
              {t("من أول يوم في الجامعة إلى أول وظيفة — مساعد واحد يعرف خطتك، ويبني جدولك، ويطابقك بالفرص.", "From the first day on campus to the first job — one assistant that knows your plan, builds your timetable and matches you with opportunities."
              )}
            </p>
          </div>
        </div>

        <div className="relative text-2xs text-white/55">{t("منصة الطالب الجامعي", "University student platform")}</div>
      </div>

      {/* ---- sign-in side ---- */}
      <div className="flex items-center justify-center p-6">
        <div className="w-full max-w-md">
          <div className="mb-6 flex items-center gap-2.5 md:hidden">
            <span className="grid h-10 w-10 place-items-center rounded-[12px] bg-brand font-display text-lg font-bold text-on-fill">م</span>
            <span className="text-xl font-bold">{t("مُرشد", "Murshid")}</span>
          </div>

          <h2 className="text-2xl font-bold">{t("تسجيل الدخول", "Sign in")}</h2>
          <p className="mt-1 text-sm text-muted">
            {t("ادخل بكلمة المرور، أو برمز يصل إلى بريدك.", "Use your password, or a one-time code sent to your email.")}
          </p>

          <LoginForm />

          <div className="mt-6 border-t border-line pt-4 text-sm">
            <span className="text-muted">{t("ليس لديك حساب؟", "No account?")}</span>{" "}
            <Link href="/register" className="font-bold text-brand">{t("سجّل كطالب", "Register as a student")}</Link>
            <span className="text-muted"> · </span>
            <Link href="/register/organization" className="font-bold text-brand">{t("تسجيل منشأة", "Register an organization")}</Link>
          </div>
          <p className="mt-4 text-xs text-muted">
            <Link href="/privacy" className="underline">{t("سياسة الخصوصية", "Privacy policy")}</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
