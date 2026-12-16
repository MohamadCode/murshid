"use client";
// Last line of defence: shown instead of a blank/dead browser page.
export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="ar" dir="rtl">
      <body style={{ fontFamily: "system-ui, sans-serif", padding: "48px 24px", background: "#fafaf9", color: "#1c1917" }}>
        <div style={{ maxWidth: 560, margin: "0 auto" }}>
          <h1 style={{ fontSize: 22, fontWeight: 700 }}>حدث خطأ غير متوقع</h1>
          <p style={{ color: "#57534e", marginTop: 8, lineHeight: 1.9 }}>
            تعذّر عرض هذه الصفحة. اضغط «إعادة المحاولة»، وإن تكرر الخطأ أرسل لنا النص التالي.
          </p>
          <pre style={{ background: "#fff", border: "1px solid #e7e5e4", borderRadius: 12, padding: 12, fontSize: 12, overflowX: "auto", direction: "ltr" }}>
            {error?.message || "unknown error"}{error?.digest ? `\ndigest: ${error.digest}` : ""}
          </pre>
          <button
            onClick={() => reset()}
            style={{ marginTop: 16, background: "#f26b0f", color: "#fff", border: 0, borderRadius: 12, padding: "10px 20px", fontWeight: 700, cursor: "pointer" }}
          >
            إعادة المحاولة
          </button>
          <a href="/dashboard" style={{ marginInlineStart: 12, color: "#f26b0f" }}>العودة للرئيسية</a>
        </div>
      </body>
    </html>
  );
}
