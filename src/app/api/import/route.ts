import { NextResponse } from "next/server";
import { getSupabase } from "@/lib/supabase";
import { parseCsv, rowsToRecords } from "@/lib/csv";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(req: Request) {
  const text = await req.text();
  if (text.length > 5_000_000) return NextResponse.json({ error: "File too large (max 5 MB)." }, { status: 413 });
  const result = rowsToRecords(parseCsv(text));
  const summary = { students: result.students.length, assessments: result.assessments.length, topicScores: result.topicScores.length, errors: result.errors.slice(0, 20), errorCount: result.errors.length };
  if (result.errors.length && !result.students.length) return NextResponse.json({ ...summary, saved: false }, { status: 400 });

  const sb = getSupabase();
  if (!sb) return NextResponse.json({ ...summary, saved: false, note: "Validated only. Connect Supabase to save imported records." });

  const chunk = async (table: string, rows: object[], onConflict: string) => {
    for (let i = 0; i < rows.length; i += 500) {
      const { error } = await sb.from(table).upsert(rows.slice(i, i + 500), { onConflict });
      if (error) throw new Error(`${table}: ${error.message}`);
    }
  };
  try {
    await chunk("students", result.students, "id");
    await chunk("assessments", result.assessments, "student_id,subject,exam");
    await chunk("topic_scores", result.topicScores, "student_id,subject,topic,exam");
  } catch (e) {
    return NextResponse.json({ ...summary, saved: false, error: (e as Error).message }, { status: 500 });
  }
  return NextResponse.json({ ...summary, saved: true });
}
