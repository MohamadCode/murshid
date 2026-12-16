import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { cookies } from "next/headers";
import "./globals.css";
import "./motion.css";
import { getLang } from "@/lib/i18n";
import { LangProvider } from "@/components/providers";
import { THEME_INIT } from "@/components/theme-init";

const plex = localFont({
  src: [
    { path: "./fonts/IBMPlexSansArabic-Regular.woff2", weight: "400" },
    { path: "./fonts/IBMPlexSansArabic-SemiBold.woff2", weight: "600" },
    { path: "./fonts/IBMPlexSansArabic-Bold.woff2", weight: "700" },
  ],
  variable: "--font-plex",
  display: "swap",
});

// وجه عربي تحريري لعناوين الصفحات والعبارات المفتاحية فقط.
const naskh = localFont({
  src: [
    { path: "./fonts/NotoNaskhArabic-SemiBold.woff2", weight: "600" },
    { path: "./fonts/NotoNaskhArabic-Bold.woff2", weight: "700" },
  ],
  variable: "--font-naskh",
  display: "swap",
});

export const metadata: Metadata = {
  title: "مُرشد — منصة الطالب الجامعي",
  description: "منصة مُرشد: رحلة الطالب الجامعية من القبول حتى التخرج في مكان واحد.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#faf8f4" },
    { media: "(prefers-color-scheme: dark)", color: "#0a0a0c" },
  ],
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const lang = await getLang();
  const saved = (await cookies()).get("theme")?.value;
  const theme = saved === "dark" || saved === "light" ? saved : undefined;
  return (
    <html
      lang={lang}
      dir={lang === "ar" ? "rtl" : "ltr"}
      data-theme={theme}
      className={`${plex.variable} ${naskh.variable}`}
      suppressHydrationWarning
    >
      <head>
        {/* لا يوجد اختيار محفوظ بعد: اتبع إعداد الجهاز قبل أول رسم. */}
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT }} />
      </head>
      <body className="min-h-screen antialiased">
        <LangProvider lang={lang}>{children}</LangProvider>
      </body>
    </html>
  );
}
