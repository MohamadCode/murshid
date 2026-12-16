import { apiUser } from "@/lib/auth";
import { handle, json } from "@/lib/api";
import { q } from "@/lib/db";
import { normalize } from "@/lib/text";
import { notify } from "@/lib/notify";

const arr = (v: unknown) => (Array.isArray(v) ? v : String(v || "").split(/[,،]/)).map((x) => String(x).trim()).filter(Boolean);

async function insertBook(b: any) {
  const kw = arr(b.keywords);
  const cc = arr(b.course_codes).map((c) => c.toUpperCase());
  const copies = Math.max(1, Number(b.copies) || 1);
  const rows = await q<{ id: number }>(
    `insert into books (title, author, year, category, language, isbn, copies, available, summary, keywords, course_codes, url, search_text)
     values ($1,$2,$3,$4,$5,$6,$7,$7,$8,$9,$10,$11,$12) returning id`,
    [b.title, b.author || "", Number(b.year) || null, b.category || "", b.language || "en", b.isbn || "", copies, b.summary || "", kw, cc, b.url || null,
      normalize([b.title, b.author, b.category, kw.join(" "), cc.join(" "), b.summary].join(" "))]
  );
  return { id: rows[0].id, cc };
}

export const POST = handle(async (req: Request) => {
  await apiUser(["librarian"]);
  const body = await req.json();
  const list = Array.isArray(body.books) ? body.books : [body];
  let added = 0;
  for (const b of list) {
    if (!b.title) continue;
    const { cc } = await insertBook(b);
    added++;
    if (cc.length) {
      // notify students currently taking a linked course
      const st = await q<{ student_id: number }>("select distinct student_id from enrollments where course_code = any($1) and status='in_progress' limit 200", [cc]);
      for (const s of st) await notify(s.student_id, `كتاب جديد لمقررك: ${b.title}`, cc.join(", "), "/library");
    }
  }
  return json({ ok: true, added });
});

export const PATCH = handle(async (req: Request) => {
  await apiUser(["librarian"]);
  const { id, copies } = await req.json();
  await q("update books set available = greatest(0, available + ($1 - copies)), copies=$1 where id=$2", [Number(copies), id]);
  return json({ ok: true });
});

export const DELETE = handle(async (req: Request) => {
  await apiUser(["librarian"]);
  const id = Number(new URL(req.url).searchParams.get("id"));
  await q("delete from books where id=$1", [id]);
  return json({ ok: true });
});
