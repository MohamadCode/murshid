import { apiUser } from "@/lib/auth";
import { handle, json } from "@/lib/api";
import { q } from "@/lib/db";
import { ingestFile } from "@/lib/ingest";
import { searchMaterials } from "@/lib/services";
import { CURRENT_TERM } from "@/lib/seed";

/** Faculty may only touch material for courses they teach. */
async function myCourses(u: { id: number; role: string }) {
  if (u.role !== "faculty") return null;
  const rows = await q<{ course_code: string }>("select distinct course_code from sections where instructor_id=$1", [u.id]);
  return rows.map((r) => r.course_code);
}

export const maxDuration = 300;

export const POST = handle(async (req: Request) => {
  const u = await apiUser(["admin", "faculty"]);
  const allowed = await myCourses(u);
  const form = await req.formData();
  const file = form.get("file") as File | null;
  const course = String(form.get("course") || "").toUpperCase().trim();
  if (!file || !course) return json({ error: "file and course are required" }, 400);
  if (allowed && !allowed.includes(course)) return json({ error: `you can only upload material for: ${allowed.join(", ")}` }, 403);
  const r = await ingestFile({ buf: new Uint8Array(await file.arrayBuffer()), filename: file.name, courseCode: course, title: String(form.get("title") || "") || undefined, uploadedBy: u.id });
  return json(r);
});

export const GET = handle(async (req: Request) => {
  await apiUser(["admin", "faculty"]);
  const sp = new URL(req.url).searchParams;
  return json(await searchMaterials(sp.get("q") || "", sp.get("course") || null, 5));
});

export const DELETE = handle(async (req: Request) => {
  const u = await apiUser(["admin", "faculty"]);
  const allowed = await myCourses(u);
  const id = Number(new URL(req.url).searchParams.get("id"));
  if (allowed) {
    const m = await q<{ course_code: string }>("select course_code from materials where id=$1", [id]);
    if (!m[0] || !allowed.includes(m[0].course_code)) return json({ error: "forbidden" }, 403);
  }
  await q("delete from materials where id=$1", [id]);
  return json({ ok: true });
});
