import { apiUser } from "@/lib/auth";
import { handle, json } from "@/lib/api";
import { q } from "@/lib/db";

const arr = (v: unknown) => String(v || "").split(/[,،]/).map((x) => x.trim()).filter(Boolean);

export const POST = handle(async (req: Request) => {
  await apiUser(["admin"]);
  const b = await req.json();
  await q(
    `insert into scholarships (name_ar, name_en, provider, kind, amount, deadline, min_gpa, majors, min_level, max_level, need_based, description_ar, description_en, documents)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)`,
    [b.name_ar, b.name_en || b.name_ar, b.provider, b.kind || "internal", b.amount, b.deadline, Number(b.min_gpa) || 0, arr(b.majors).map((m) => m.toUpperCase()), Number(b.min_level) || 1, Number(b.max_level) || 10, !!b.need_based, b.description_ar, b.description_en || b.description_ar, arr(b.documents)]
  );
  return json({ ok: true });
});
