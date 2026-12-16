import { notFound } from "next/navigation";
import { one } from "@/lib/db";
import { CvSheet } from "@/app/(app)/cv/builder";

export const dynamic = "force-dynamic";

export default async function Portfolio({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const r = await one<{ data: any }>("select data from cvs where student_id=$1", [Number(id)]);
  if (!r?.data?.public) notFound();
  return (
    <div className="mx-auto max-w-3xl p-6">
      <div className="mb-3 text-xs text-muted">مُرشد · الملف الإلكتروني للطالب</div>
      <CvSheet cv={r.data} />
    </div>
  );
}
