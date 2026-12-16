// Text helpers shared by search features (Arabic + English)
export function normalize(s: string): string {
  return (s || "")
    .toLowerCase()
    .replace(/[ً-ٰٟ]/g, "") // tashkeel
    .replace(/ـ/g, "") // tatweel
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/ؤ/g, "و")
    .replace(/ئ/g, "ي")
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const STOP = new Set(
  "في من على الى إلى عن ما ماذا هل كيف لماذا او أو و ثم مع هذا هذه ذلك التي الذي عند كل اي أي انا أنا ابغى ابي أبي اريد أريد لي لو the a an of to in on for and or is are what how why with about me my i".split(
    " "
  ).map(normalize)
);

export function keywords(s: string): string[] {
  const words = normalize(s)
    .split(" ")
    .filter((w) => w.length > 1 && !STOP.has(w));
  const out = new Set<string>();
  for (const w of words) {
    out.add(w);
    // strip Arabic definite article for better recall
    if (w.startsWith("ال") && w.length > 3) out.add(w.slice(2));
    if (w.startsWith("وال") && w.length > 4) out.add(w.slice(3));
  }
  return [...out].slice(0, 24);
}

/** Build a Postgres to_tsquery string: word1:* | word2:* ... */
export function tsQuery(words: string[]): string {
  const safe = words.map((w) => w.replace(/[^\p{L}\p{N}]/gu, "")).filter(Boolean);
  return safe.map((w) => `${w}:*`).join(" | ");
}

export function minToTime(m: number): string {
  const h = Math.floor(m / 60);
  const mm = String(m % 60).padStart(2, "0");
  return `${String(h).padStart(2, "0")}:${mm}`;
}

export const DAYS = ["SUN", "MON", "TUE", "WED", "THU"] as const;
export const DAY_AR: Record<string, string> = { SUN: "الأحد", MON: "الاثنين", TUE: "الثلاثاء", WED: "الأربعاء", THU: "الخميس" };
export const DAY_EN: Record<string, string> = { SUN: "Sun", MON: "Mon", TUE: "Tue", WED: "Wed", THU: "Thu" };
