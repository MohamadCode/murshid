import { NextResponse } from "next/server";
import { handle } from "@/lib/api";
import { apiUser } from "@/lib/auth";
import { guardMutation, fail } from "@/lib/guard";
import { audit } from "@/lib/audit";
import { q, one } from "@/lib/db";
import { sendOrgDecision } from "@/lib/email";

export const dynamic = "force-dynamic";

/** Approve or reject an employer application. */
export const PATCH = handle(async (req: Request) => {
  const admin = await apiUser(["admin"]);
  await guardMutation("admin:orgs", 40, 300);
  const b = await req.json().catch(() => ({}) as any);
  const id = Number(b.id);
  const decision = b.decision === "approved" ? "approved" : b.decision === "rejected" ? "rejected" : null;
  if (!Number.isInteger(id) || !decision) fail(400, "طلب غير صحيح.");

  const org = await one<any>(
    "select o.*, u.email from organizations o join users u on u.id = o.user_id where o.id=$1",
    [id]
  );
  if (!org) fail(404, "المنشأة غير موجودة.");

  await q("update organizations set status=$2, reviewed_by=$3, reviewed_at=now() where id=$1", [id, decision, admin.id]);
  await q("update users set status=$2 where id=$1", [org.user_id, decision === "approved" ? "active" : "suspended"]);
  await sendOrgDecision(org.email, org.name, decision === "approved", String(b.reason || ""));
  await audit(admin, "admin.org_reviewed", { entity: "organization", entityId: id, meta: { decision, name: org.name } });
  return NextResponse.json({ ok: true });
});
