// Course-material ingestion: PDF / PPTX / TXT -> per-page text rows (searchable).
import { q, one } from "./db";
import { normalize } from "./text";

export async function extractPages(buf: Uint8Array, filename: string): Promise<string[]> {
  const ext = filename.toLowerCase().split(".").pop();
  if (ext === "pdf") {
    const { extractText, getDocumentProxy } = await import("unpdf");
    const pdf = await getDocumentProxy(buf);
    const { text } = await extractText(pdf, { mergePages: false });
    return (text as string[]).map((t) => t.replace(/\s+\n/g, "\n").trim());
  }
  if (ext === "pptx") {
    const JSZip = (await import("jszip")).default;
    const zip = await JSZip.loadAsync(buf);
    const slides = Object.keys(zip.files)
      .filter((f) => /^ppt\/slides\/slide\d+\.xml$/.test(f))
      .sort((a, b) => Number(a.match(/\d+/)![0]) - Number(b.match(/\d+/)![0]));
    const out: string[] = [];
    for (const s of slides) {
      const xml = await zip.files[s].async("string");
      const texts = [...xml.matchAll(/<a:t>([^<]*)<\/a:t>/g)].map((m) => m[1]);
      const notesFile = s.replace("slides/slide", "notesSlides/notesSlide");
      let notes = "";
      if (zip.files[notesFile]) {
        const nx = await zip.files[notesFile].async("string");
        notes = [...nx.matchAll(/<a:t>([^<]*)<\/a:t>/g)].map((m) => m[1]).join(" ");
      }
      out.push(decode(texts.join("\n") + (notes ? `\n[Notes] ${notes}` : "")));
    }
    return out;
  }
  // txt / md: split every ~3000 characters as a "page"
  const text = new TextDecoder().decode(buf);
  const pages: string[] = [];
  for (let i = 0; i < text.length; i += 3000) pages.push(text.slice(i, i + 3000));
  return pages;
}

function decode(s: string) {
  return s.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'");
}

export async function ingestFile(opts: {
  buf: Uint8Array;
  filename: string;
  courseCode: string;
  title?: string;
  uploadedBy?: number | null;
  onProgress?: (done: number, total: number) => void;
}) {
  const course = opts.courseCode.toUpperCase().trim();
  const existing = await one<{ id: number }>("select id from materials where course_code=$1 and filename=$2", [course, opts.filename]);
  if (existing) await q("delete from materials where id=$1", [existing.id]); // re-ingest replaces old copy
  const pages = await extractPages(opts.buf, opts.filename);
  const mat = await one<{ id: number }>(
    "insert into materials (course_code, title, filename, pages, status, uploaded_by) values ($1,$2,$3,$4,'processing',$5) returning id",
    [course, opts.title || opts.filename.replace(/\.[^.]+$/, ""), opts.filename, pages.length, opts.uploadedBy ?? null]
  );
  const id = mat!.id;
  const BATCH = 50;
  let empty = 0;
  for (let i = 0; i < pages.length; i += BATCH) {
    const chunk = pages.slice(i, i + BATCH);
    const values: unknown[] = [];
    const rows: string[] = [];
    chunk.forEach((content, j) => {
      if (!content || content.trim().length < 20) empty++;
      const b = values.length;
      rows.push(`($${b + 1},$${b + 2},$${b + 3},$${b + 4},$${b + 5})`);
      values.push(id, course, i + j + 1, content.slice(0, 20000), normalize(content).slice(0, 20000));
    });
    await q(`insert into material_pages (material_id, course_code, page_no, content, search_text) values ${rows.join(",")}`, values);
    opts.onProgress?.(Math.min(i + BATCH, pages.length), pages.length);
  }
  await q("update materials set status='ready' where id=$1", [id]);
  return { id, pages: pages.length, emptyPages: empty, scanned: pages.length > 0 && empty / pages.length > 0.5 };
}
