"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useT } from "@/components/providers";
import { Card } from "@/components/ui";

export function PrivacyBox() {
  const t = useT();
  const router = useRouter();
  const [confirm, setConfirm] = useState("");
  const [open, setOpen] = useState(false);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const remove = async () => {
    setBusy(true); setErr("");
    const r = await fetch("/api/account", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ confirm }),
    });
    const d = await r.json().catch(() => ({}));
    setBusy(false);
    if (!r.ok) return setErr(d?.error || t("تعذّر الحذف.", "Could not delete."));
    router.push("/login");
    router.refresh();
  };

  return (
    <Card title={t("بياناتك وحقوقك", "Your data and rights")}>
      <p className="text-sm text-muted">
        {t("لك أن تطّلع على كل ما نحتفظ به عنك، وأن تحذفه نهائيًا متى شئت.", "You may review everything we hold about you, and delete it permanently at any time."
        )}
      </p>

      <div className="mt-3 flex flex-wrap gap-2">
        <a href="/api/account" className="btn-ghost text-sm">{t("نزّل نسخة من بياناتي", "Download my data")}</a>
        <Link href="/privacy" className="btn-ghost text-sm">{t("سياسة الخصوصية", "Privacy policy")}</Link>
      </div>

      <div className="mt-4 rounded-xl border border-red-200 bg-red-50/50 p-3">
        <div className="text-sm font-bold text-red-700">{t("حذف الحساب نهائيًا", "Delete account permanently")}</div>
        <p className="mt-1 text-xs text-red-700/80">
          {t("يُحذف حسابك وكل سجلاتك: المقررات، والمواعيد، والطلبات. لا يمكن التراجع.", "Your account and all records are removed. This cannot be undone."
          )}
        </p>
        {!open ? (
          <button onClick={() => setOpen(true)} className="btn-ghost mt-2 text-xs text-red-700">
            {t("أريد حذف حسابي", "I want to delete my account")}
          </button>
        ) : (
          <div className="mt-2 space-y-2">
            <label className="label" htmlFor="confirm">{t("اكتب كلمة «حذف» للتأكيد", "Type the Arabic word for delete to confirm")}</label>
            <input id="confirm" className="input" value={confirm} onChange={(e) => setConfirm(e.target.value)} placeholder="حذف" />
            {err && <div role="alert" className="text-xs text-red-700">{err}</div>}
            <div className="flex gap-2">
              <button disabled={busy || confirm.trim() !== "حذف"} onClick={remove} className="btn-primary !bg-red-600 text-xs">
                {busy ? "…" : t("حذف نهائي", "Delete permanently")}
              </button>
              <button onClick={() => { setOpen(false); setConfirm(""); setErr(""); }} className="btn-ghost text-xs">
                {t("تراجع", "Cancel")}
              </button>
            </div>
          </div>
        )}
      </div>
    </Card>
  );
}
