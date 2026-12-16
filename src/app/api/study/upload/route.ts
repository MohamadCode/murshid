// Large personal files: index them as a private "course" (MY-<userId>) so they can be searched page by page.
import { apiUser } from "@/lib/auth";
import { handle, json } from "@/lib/api";
import { ingestFile } from "@/lib/ingest";

export const maxDuration = 300;

export const POST = handle(async (req: Request) => {
  const u = await apiUser(["student"]);
  const form = await req.formData();
  const file = form.get("file") as File;
  if (!file) return json({ error: "no file" }, 400);
  const buf = new Uint8Array(await file.arrayBuffer());
  if (form.get("mode") === "count" && file.name.toLowerCase().endsWith(".pdf")) {
    const { getDocumentProxy } = await import("unpdf");
    const pdf = await getDocumentProxy(buf.slice());
    return json({ pages: pdf.numPages });
  }
  const r = await ingestFile({ buf, filename: file.name, courseCode: `MY-${u.id}`, uploadedBy: u.id });
  return json({ ...r, course: `MY-${u.id}` });
});
