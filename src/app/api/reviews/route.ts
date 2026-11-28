import { NextResponse } from "next/server";
import { listReviews, saveReview } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const id = new URL(req.url).searchParams.get("studentId") ?? undefined;
  return NextResponse.json({ reviews: await listReviews(id) });
}

export async function POST(req: Request) {
  const b = await req.json().catch(() => ({}));
  if (!b.studentId || !["approved", "edited", "rejected"].includes(b.status)) {
    return NextResponse.json({ error: "studentId and a valid status are required" }, { status: 400 });
  }
  const review = await saveReview({
    student_id: String(b.studentId),
    insight_id: b.insightId ?? null,
    status: b.status,
    faculty_note: b.note ? String(b.note).slice(0, 2000) : null,
    reviewer: b.reviewer ? String(b.reviewer).slice(0, 100) : "Faculty",
  });
  return NextResponse.json({ review });
}
