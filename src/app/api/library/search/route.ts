import { apiUser } from "@/lib/auth";
import { handle, json } from "@/lib/api";
import { searchBooks } from "@/lib/services";
import { aiEnabled, completeJSON } from "@/lib/claude";

export const GET = handle(async (req: Request) => {
  await apiUser();
  const sp = new URL(req.url).searchParams;
  const query = sp.get("q") || "";
  let expanded: string[] = [];
  // Claude turns a natural-language request (Arabic or English) into catalog keywords
  if (aiEnabled() && process.env.EXPAND_QUERIES === "1" && query.split(/\s+/).length > 2) {
    const r = await completeJSON<{ keywords: string[] }>({
      system: "Convert a student's library search request into 4-8 short catalog keywords in English (and Arabic if the request is Arabic). JSON: {\"keywords\": [..]}",
      prompt: query,
      maxTokens: 200,
    }).catch(() => null);
    expanded = r?.keywords || [];
  }
  let books = await searchBooks(query, expanded, 20);
  const cat = sp.get("cat");
  if (cat) books = books.filter((b) => b.category === cat);
  return json({ books, expanded });
});
