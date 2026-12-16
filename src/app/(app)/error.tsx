"use client";
export default function AppError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="card">
      <h2 className="text-lg font-bold">حدث خطأ في هذه الصفحة</h2>
      <p className="mt-1 text-sm text-muted">اضغط «إعادة المحاولة». إن تكرر الخطأ أرسل لنا النص التالي.</p>
      <pre className="mt-3 max-h-64 overflow-auto rounded-xl border border-line bg-paper p-3 text-xs" dir="ltr">
        {error?.message || "unknown error"}
        {error?.digest ? `\ndigest: ${error.digest}` : ""}
        {error?.stack ? `\n\n${error.stack.split("\n").slice(0, 10).join("\n")}` : ""}
      </pre>
      <div className="mt-4 flex gap-2">
        <button onClick={() => reset()} className="btn-primary">إعادة المحاولة</button>
        <a href="/dashboard" className="btn-ghost">الرئيسية</a>
      </div>
    </div>
  );
}
