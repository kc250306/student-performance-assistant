import { getDataset } from "@/lib/data";
import { CSV_HEADER } from "@/lib/csv";

export const dynamic = "force-dynamic";

const cell = (v: string | number) => (typeof v === "number" ? String(v) : `"${v.replace(/"/g, '""')}"`);

/** Current records as one CSV, in the same layout the import accepts. */
export async function GET() {
  const ds = await getDataset();
  const students = new Map(ds.students.map((s) => [s.id, s]));
  const exams = new Map(ds.assessments.map((a) => [`${a.student_id}|${a.subject}|${a.exam}`, a]));
  const lines = [CSV_HEADER.join(",")];
  for (const t of ds.topicScores) {
    const s = students.get(t.student_id), a = exams.get(`${t.student_id}|${t.subject}|${t.exam}`);
    if (!s || !a) continue;
    lines.push([s.id, s.name, s.course, s.semester, t.subject, t.exam, a.internal_marks, a.assignment_marks, a.attendance_pct, t.topic, t.score, t.assessment_date].map(cell).join(","));
  }
  const date = new Date().toISOString().slice(0, 10);
  return new Response(lines.join("\n") + "\n", {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="student-records-${date}.csv"` },
  });
}
