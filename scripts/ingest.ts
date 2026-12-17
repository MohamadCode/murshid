/**
 * Bulk-ingest course materials (PDF / PPTX / TXT) into the database.
 *
 *   data/materials/CS350/Database-Textbook.pdf
 *   data/materials/CS353/Algorithms.pdf
 *
 *   npm run ingest                 # all folders, skips files already indexed
 *   npm run ingest -- --force      # re-index everything
 *   npm run ingest -- --dir "D:/Courses"   # another root folder
 *
 * Local mode (no DATABASE_URL): stop `npm run dev` first (the embedded DB allows one process at a time).
 */
import "./_env";
import fs from "node:fs";
import path from "node:path";
import { one } from "../src/lib/db";
import { ingestFile } from "../src/lib/ingest";

const args = process.argv.slice(2);
const force = args.includes("--force");
const dirArg = args.indexOf("--dir");
const root = dirArg >= 0 ? args[dirArg + 1] : path.join(process.cwd(), "data", "materials");

async function main() {
  if (!fs.existsSync(root)) throw new Error(`Folder not found: ${root}`);
  const courses = fs.readdirSync(root, { withFileTypes: true }).filter((d) => d.isDirectory());
  if (!courses.length) console.log(`No course folders in ${root}. Create e.g. ${path.join(root, "CS350")} and put PDFs inside.`);
  let totalPages = 0;
  const started = Date.now();
  for (const c of courses) {
    const code = c.name.toUpperCase();
    const files = fs.readdirSync(path.join(root, c.name)).filter((f) => /\.(pdf|pptx|txt|md)$/i.test(f));
    for (const f of files) {
      const existing = await one<{ status: string; pages: number }>("select status, pages from materials where course_code=$1 and filename=$2", [code, f]);
      if (existing?.status === "ready" && !force) {
        console.log(`⏭  ${code}/${f} (already indexed, ${existing.pages} pages)`);
        continue;
      }
      const t0 = Date.now();
      process.stdout.write(`⏳ ${code}/${f} … `);
      const buf = new Uint8Array(fs.readFileSync(path.join(root, c.name, f)));
      const r = await ingestFile({
        buf, filename: f, courseCode: code,
        onProgress: (d, n) => process.stdout.write(`\r⏳ ${code}/${f} … ${d}/${n} pages   `),
      });
      totalPages += r.pages;
      console.log(`\r✅ ${code}/${f}: ${r.pages} pages in ${((Date.now() - t0) / 1000).toFixed(1)}s${r.scanned ? "  ⚠️ looks scanned — run OCR first (see docs/SETUP_GUIDE.md)" : ""}`);
    }
  }
  console.log(`\nDone. ${totalPages} new pages indexed in ${((Date.now() - started) / 1000).toFixed(0)}s.`);
  process.exit(0);
}
main().catch((e) => { console.error("\n❌", e.message); process.exit(1); });
