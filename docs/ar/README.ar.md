# مُرشد (Murshid) — رفيق الطالب الذكي

منصة جامعية واحدة تغطي رحلة الطالب من القبول حتى التخرج، ويعمل فيها مساعد ذكي واحد مدعوم بـ **Claude (Haiku 4.5)**.
المسار: **فَرق في حياة الطالب**. البيانات الموجودة تجريبية لجامعة افتراضية اسمها «جامعة المستقبل».

A unified, bilingual (Arabic/English) student-success platform powered by Claude.

---

## التشغيل السريع (Windows / macOS / Linux)

```bash
# 1) المتطلبات: Node.js 20 أو أحدث (https://nodejs.org)
npm install

# 2) إعداد المتغيرات
copy .env.example .env.local      # في Windows
# cp .env.example .env.local      # في macOS/Linux
# ضع مفتاح Claude في ANTHROPIC_API_KEY داخل .env.local

# 3) التحقق من الاتصال بـ Claude (اختياري)
npm run check:claude

# 4) تشغيل النظام
npm run dev
# افتح http://localhost:3000   — كلمة المرور لكل الحسابات التجريبية: demo1234
```

إذا تُرك `DATABASE_URL` فارغًا تُنشأ قاعدة بيانات مدمجة داخل مجلد `.data`، وتُعبَّأ ببيانات العرض تلقائيًا عند أول تشغيل.
وإذا لم يُضبط مفتاح Claude يعمل النظام في **وضع العرض**، فتعمل الأدوات والبحث، لكن ردود الذكاء الاصطناعي تكون مبسطة.

## الحسابات التجريبية

| الدور | البريد |
|---|---|
| طالبة (سارة) | student@murshid.edu |
| **علي الوصيبعي** — سنة ثالثة متعثر (معدل ١٫٩٥، رسوب في مقررين) | **ali@murshid.edu** |
| **محمد الرزيحان** — طالب مستجد (المستوى ١، لا سجل بعد) | **mohammed.r@murshid.edu** |
| **محمد منلا** — خريج بمستوى متوسط يبحث عن تدريب (معدل ٢٫٧١) | **mohammed.m@murshid.edu** |
| **أمجاد الزهراني** — خريجة متفوقة (معدل ٣٫٩٤) | **amjad@murshid.edu** |
| مرشد أكاديمي | advisor@murshid.edu |
| مرشدة نفسية | counselor@murshid.edu |
| المركز الصحي | clinic@murshid.edu |
| أمين المكتبة | library@murshid.edu |
| مركز الأمن | security@murshid.edu |
| خدمات ذوي الإعاقة | access@murshid.edu |
| شركة (جهة تدريب) | company@horizon.example |
| مدير النظام | admin@murshid.edu |

> **سيناريو العرض:** محمد منلا وأمجاد الزهراني مقدَّمان على الفرصة نفسها
> (*متدرب تحليل بيانات — شركة الأفق للتقنية*). محرك المطابقة يعطي أمجاد **١٠٠٪**
> ومحمد **٧٤٪**، والفارق كله في المهارات: الفرصة تطلب
> Python و SQL و Power BI و Data visualization، وأمجاد تملكها كاملة بينما محمد يملك Python فقط.
> افتح `company@horizon.example` ← **بوابة جهات التدريب والتوظيف** لترى الاثنين مرتَّبين حسب التطابق.

## النشر والصيانة

- **`رفع-المشروع-على-GitHub.md`** — رفع المشروع على GitHub، إضافة الفريق كـ Collaborators،
  وربط Vercel ليصبح كل `git push` نشرًا تلقائيًا. اقرأه أولًا إن كنت ستعمل مع فريق.
- **`دليل-النشر-والطوارئ.md`** — النشر على Vercel، المتغيّرات، وشجرة قرار لكل عطل محتمل.
- **نبضة القاعدة:** `vercel.json` فيه مهمة يومية تطرق `/api/keepalive` لتمنع Supabase من
  تجميد المشروع المجاني بعد سبعة أيام خمول.

## إضافة المناهج (ملفات كبيرة)

```
data/materials/CS210/Database-Textbook.pdf
data/materials/CS220/Algorithms.pdf
```
```bash
npm run ingest            # يفهرس كل الملفات مرة واحدة ويتخطى ما سبق فهرسته
npm run ingest -- --force # إعادة الفهرسة
```
> في الوضع المحلي أوقف `npm run dev` قبل تشغيل السكربت.

## الأوامر

| الأمر | الوظيفة |
|---|---|
| `npm run dev` | تشغيل وضع التطوير |
| `npm run build && npm start` | نسخة الإنتاج |
| `npm run db:setup` | إنشاء الجداول والبيانات التجريبية في قاعدة البيانات المحددة |
| `npm run ingest` | فهرسة المناهج من `data/materials` |
| `npm run check:claude` | اختبار مفتاح Claude |
| `npm run iot:sim` | محاكي أجهزة إنترنت الأشياء |

## البنية

```
src/lib/assistant.ts    المساعد الموحّد (Claude Tool Use + 16 أداة)
src/lib/claude.ts       الاتصال بـ Claude (المفتاح يبقى على الخادم فقط)
src/lib/academics.ts    مؤشر التعثر، توصيات المقررات، خطة التخرج، حاسبة "ماذا لو"
src/lib/scheduler.ts    بناء جدول بلا تعارض (خوارزمية بحث بالقيود)
src/lib/campus.ts       خريطة الحرم وأقصر مسار (مع المسار الميسّر)
src/lib/matching.ts     مطابقة الفرص، المنح، الزملاء، زملاء السكن، الجاهزية المهنية
src/lib/services.ts     المكتبة، البحث عن المواقع، العافية، البحث في المناهج (RAG)
src/lib/ingest.ts       استخراج نص PDF/PPTX صفحةً صفحة
db/schema.sql           مخطط قاعدة البيانات (PostgreSQL / Supabase)
hardware/               كود ESP32 لزر الطوارئ ومستشعر الإشغال
scripts/                الفهرسة، الإعداد، المحاكي، فحص Claude
```

للتفاصيل الكاملة راجع **دليل الإعداد والاستخدام** (ملف PDF المرفق).
