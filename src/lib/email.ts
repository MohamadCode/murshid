// Transactional email through Resend. Without a key the message is logged to the
// server console instead, so local development needs no account.
import { UNIVERSITY } from "./university";

const FROM = process.env.MAIL_FROM || "مُرشد <noreply@murshid.app>";

export function mailEnabled() {
  return !!(process.env.RESEND_API_KEY || "").trim();
}

async function send(to: string, subject: string, html: string, text: string) {
  if (!mailEnabled()) {
    console.log(`\n[mail:dev]  ${to}\n[mail:dev] ${subject}\n[mail:dev] ${text}\n`);
    return { ok: true, dev: true as const };
  }
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${(process.env.RESEND_API_KEY || "").trim()}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ from: FROM, to: [to], subject, html, text }),
  });
  if (!r.ok) {
    const detail = await r.text().catch(() => "");
    console.error("[mail] resend failed", r.status, detail.slice(0, 300));
    return { ok: false as const, status: r.status, detail: detail.slice(0, 200) };
  }
  return { ok: true as const };
}

function shell(title: string, body: string) {
  return `<!doctype html><html lang="ar" dir="rtl"><body style="margin:0;background:#faf9f7;font-family:-apple-system,Segoe UI,Tahoma,sans-serif">
<div style="max-width:480px;margin:32px auto;background:#fff;border:1px solid #eee7e1;border-radius:16px;overflow:hidden">
  <div style="background:#1c1917;padding:18px 24px;color:#fff;font-weight:700;font-size:18px">مُرشد · ${UNIVERSITY.name_ar}</div>
  <div style="padding:24px;color:#1c1917;line-height:1.9;font-size:15px">
    <div style="font-weight:700;font-size:17px;margin-bottom:10px">${title}</div>
    ${body}
  </div>
  <div style="padding:14px 24px;background:#faf9f7;color:#8a817c;font-size:12px">
    إذا لم تطلب هذه الرسالة فتجاهلها، ولن يحدث أي تغيير على حسابك.
  </div>
</div></body></html>`;
}

export function sendCode(to: string, code: string, purpose: "login" | "register" | "invite") {
  const what =
    purpose === "register" ? "رمز إنشاء حسابك" : purpose === "invite" ? "رمز تفعيل حسابك" : "رمز الدخول";
  const html = shell(
    what,
    `<p>استخدم هذا الرمز خلال ١٠ دقائق:</p>
     <div style="font-size:34px;letter-spacing:10px;font-weight:700;text-align:center;background:#faf9f7;border:1px solid #eee7e1;border-radius:12px;padding:16px 0;margin:14px 0;direction:ltr">${code}</div>
     <p style="color:#8a817c;font-size:13px">لا تشارك هذا الرمز مع أحد. فريق مُرشد لن يطلبه منك أبدًا.</p>`
  );
  return send(to, `${what}: ${code}`, html, `${what}: ${code}\nصالح لعشر دقائق.`);
}

export function sendOrgDecision(to: string, orgName: string, approved: boolean, reason?: string) {
  const title = approved ? "تم اعتماد منشأتكم" : "لم يُعتمد طلب التسجيل";
  const body = approved
    ? `<p>تم اعتماد <b>${orgName}</b> في منصة مُرشد. يمكنكم الآن تسجيل الدخول ونشر فرص التدريب والوظائف.</p>`
    : `<p>لم يُعتمد طلب تسجيل <b>${orgName}</b> حاليًا.</p>${reason ? `<p>السبب: ${reason}</p>` : ""}`;
  return send(to, title, shell(title, body), title);
}
