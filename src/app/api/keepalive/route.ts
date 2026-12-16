// نبضة يومية تُبقي قاعدة البيانات مستيقظة.
//
// الخطة المجانية في Supabase تُجمّد المشروع بعد سبعة أيام بلا أي نشاط، فيتوقف
// الموقع عن العمل حتى يُستعاد يدويًا من لوحة التحكم. مهمة Vercel المجدولة في
// vercel.json تطرق هذا المسار مرة كل يوم، فيُنفَّذ استعلام بسيط يكفي ليُحتسب
// نشاطًا ولا تُجمَّد القاعدة أبدًا.
//
// المسار للقراءة فقط: لا يكتب شيئًا ولا يكشف بيانات، فلا يحتاج مفتاحًا.
import { q } from "@/lib/db";
import { json } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function GET() {
  const started = Date.now();
  try {
    const [row] = await q<{ n: number }>("select count(*)::int as n from users");
    return json({
      ok: true,
      database: process.env.DATABASE_URL ? "postgres" : "pglite",
      users: row?.n ?? 0,
      ms: Date.now() - started,
      at: new Date().toISOString(),
    });
  } catch (e) {
    // ٥٠٣ لا ٥٠٠: الخدمة نفسها سليمة، لكن القاعدة لا تستجيب الآن.
    return json({ ok: false, error: (e as Error).message, at: new Date().toISOString() }, 503);
  }
}
