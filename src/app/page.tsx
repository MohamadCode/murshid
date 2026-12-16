import Link from "next/link";
import { getT } from "@/lib/i18n";
import { getUser, homeFor } from "@/lib/auth";
import { Icon } from "@/components/icons";

export const dynamic = "force-dynamic";

const FEATURES: [string, string, string, string][] = [
  ["cap", "الإرشاد الأكاديمي", "Academic advising", "توصيات مقررات، وإنذار مبكر للتعثر، وخطة تخرج مخصّصة."],
  ["heart", "العافية والدعم الطلابي", "Wellbeing & support", "إنذار مبكر، وتمارين تهدئة، وربط مباشر بالمرشد النفسي."],
  ["calendar", "جدول بلا تعارض", "Conflict-free timetable", "يبحث في كل الشُعب ويقترح أفضل ثلاثة جداول."],
  ["pin", "خريطة الحرم الجامعي", "Campus map", "ابحث عن أي مبنى أو قاعة أو مكتب، مع مسارات ميسّرة."],
  ["users", "زملاء الدراسة", "Study peers", "مجموعات مذاكرة، ومدرّسون أقران، وزملاء سكن متوافقون."],
  ["books", "المكتبة الرقمية", "Digital library", "بحث ذكي، وتوصيات، وتنبؤ بالطلب لأمين المكتبة."],
  ["award", "المنح والمساعدات", "Scholarships & aid", "أهليتك لكل منحة وما ينقصك، مع تذكير بالمواعيد."],
  ["flag", "الجاهزية المهنية", "Career readiness", "خارطة مهارات، ودورات، ومسابقات، ومحاكاة مقابلات."],
  ["access", "الإتاحة والتسهيلات", "Accessibility", "قراءة صوتية، ووصف الشرائح، وطلبات التسهيلات."],
  ["shield", "السلامة والطوارئ", "Safety & emergencies", "زر طوارئ، ومستشعرات إشغال، وأساور ذكية."],
  ["pen", "شرح المقررات والمذاكرة", "Course explainer", "شرح الشرائح والمناهج مع ذكر رقم الصفحة."],
  ["briefcase", "التدريب التعاوني والوظائف", "Co-op & jobs", "نسبة تطابق مفسَّرة لكل فرصة، والتقديم بضغطة واحدة."],
  ["file", "السيرة الذاتية", "Curriculum vitae", "سيرة من سجلك الفعلي، وتحليل فجوات المهارات."],
];

export default async function Home() {
  const { t } = await getT();
  const user = await getUser();
  return (
    <div className="island-dark relative min-h-screen bg-paper text-ink">
      <div className="hero-aura" aria-hidden />
      <div className="relative mx-auto max-w-6xl px-5 py-10">
        <header className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="grid h-10 w-10 place-items-center rounded-[12px] bg-brand font-display text-xl font-bold text-on-fill">م</span>
            <span className="font-display text-xl font-bold">{t("مُرشد", "Murshid")}</span>
          </div>
          <Link href={user ? homeFor(user.role) : "/login"} className="btn-primary">
            {user ? t("لوحتي", "My dashboard") : t("تسجيل الدخول", "Sign in")}
          </Link>
        </header>

        <section className="hero-in py-16 md:py-24">
          <div className="font-semibold text-brand">{t("المسار الأول — فَرق في حياة الطالب", "Track 1 — Impact on student life")}</div>
          <h1 className="mt-4 font-display text-4xl font-bold leading-tight md:text-6xl">
            {t("رفيق واحد ذكي", "One smart companion")}
            <br />
            {t("لرحلة الطالب كاملة", "for the whole student journey")}
          </h1>
          <p className="mt-6 max-w-2xl text-lg leading-9 text-ink-2">
            {t(
              "من القبول حتى التخرج: مساعد موحّد يفهم سؤالك ويحوّله للخدمة المناسبة، مع لوحات للمرشدين والطاقم الصحي والمكتبة والأمن وجهات التدريب.",
              "From admission to graduation: a unified assistant that routes each question to the right service, with consoles for advisors, counsellors, library, security and employers."
            )}
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/login" className="btn-primary !min-h-12 !px-6 text-base">{t("جرّب العرض التجريبي", "Try the demo")}</Link>
            <a href="#features" className="btn !min-h-12 border border-line !px-6 text-base hover:bg-paper-2">{t("الخدمات", "Services")}</a>
          </div>
        </section>

        <section id="features" className="grid gap-3 pb-16 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(([icon, ar, en, desc], i) => (
            <div key={i} className="panel p-5">
              <div className="flex items-center justify-between">
                <span className="grid h-10 w-10 place-items-center rounded-[12px] bg-brand-soft text-brand">
                  <Icon name={icon} size={20} />
                </span>
                <span className="tabular text-xs text-muted">{String(i + 1).padStart(2, "0")}</span>
              </div>
              <div className="mt-3 font-bold">{t(ar, en)}</div>
              <div className="mt-1 text-sm leading-6 text-muted">{desc}</div>
            </div>
          ))}
        </section>

        <footer className="border-t border-line py-6 text-xs text-muted">
          {t("منصة مُرشد — نسخة العرض ببيانات تجريبية.", "Murshid — preview build with demo data.")}
        </footer>
      </div>
    </div>
  );
}
