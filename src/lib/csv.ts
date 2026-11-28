// CSV import in the same flat layout as /students.csv (one row per student x subject x exam x topic).
export const CSV_HEADER = ["student_id", "student_name", "course", "semester", "subject", "exam", "internal_marks", "assignment_marks", "attendance_pct", "topic_name", "topic_score", "assessment_date"] as const;

export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [], cell = "", q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') q = false;
      else cell += c;
    } else if (c === '"') q = true;
    else if (c === ",") { row.push(cell); cell = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(cell); cell = "";
      if (row.some((x) => x.trim() !== "")) rows.push(row);
      row = [];
    } else cell += c;
  }
  row.push(cell);
  if (row.some((x) => x.trim() !== "")) rows.push(row);
  return rows;
}

export type ImportResult = {
  students: { id: string; name: string; course: string; semester: number }[];
  assessments: { student_id: string; subject: string; exam: string; assessment_date: string; internal_marks: number; internal_max: number; assignment_marks: number; assignment_max: number; attendance_pct: number }[];
  topicScores: { student_id: string; subject: string; topic: string; exam: string; assessment_date: string; score: number }[];
  errors: string[];
};

export function rowsToRecords(rows: string[][]): ImportResult {
  const errors: string[] = [];
  const header = rows[0]?.map((h) => h.trim().toLowerCase()) ?? [];
  const col = Object.fromEntries(CSV_HEADER.map((h) => [h, header.indexOf(h)]));
  const missing = CSV_HEADER.filter((h) => col[h] < 0);
  if (missing.length) return { students: [], assessments: [], topicScores: [], errors: [`Missing columns: ${missing.join(", ")}`] };

  const students = new Map<string, ImportResult["students"][number]>();
  const assessments = new Map<string, ImportResult["assessments"][number]>();
  const topicScores = new Map<string, ImportResult["topicScores"][number]>();
  rows.slice(1).forEach((r, i) => {
    const get = (k: (typeof CSV_HEADER)[number]) => (r[col[k]] ?? "").trim();
    const line = i + 2;
    const id = get("student_id"), subject = get("subject"), exam = get("exam"), date = get("assessment_date"), topic = get("topic_name");
    const nums = { internal: Number(get("internal_marks")), assignment: Number(get("assignment_marks")), attendance: Number(get("attendance_pct")), score: Number(get("topic_score")), semester: Number(get("semester")) };
    if (!id || !subject || !exam || !/^\d{4}-\d{2}-\d{2}$/.test(date)) { errors.push(`Line ${line}: student_id, subject, exam and assessment_date (YYYY-MM-DD) are required.`); return; }
    if ([nums.internal, nums.assignment, nums.attendance].some((n) => Number.isNaN(n)) || nums.internal < 0 || nums.internal > 50 || nums.assignment < 0 || nums.assignment > 20 || nums.attendance < 0 || nums.attendance > 100) {
      errors.push(`Line ${line}: internal_marks must be 0-50, assignment_marks 0-20, attendance_pct 0-100.`); return;
    }
    students.set(id, { id, name: get("student_name") || id, course: get("course") || "Unknown", semester: Number.isNaN(nums.semester) ? 1 : nums.semester });
    assessments.set(`${id}|${subject}|${exam}`, { student_id: id, subject, exam, assessment_date: date, internal_marks: nums.internal, internal_max: 50, assignment_marks: nums.assignment, assignment_max: 20, attendance_pct: nums.attendance });
    if (topic) {
      if (Number.isNaN(nums.score) || nums.score < 0 || nums.score > 100) errors.push(`Line ${line}: topic_score must be 0-100.`);
      else topicScores.set(`${id}|${subject}|${topic}|${exam}`, { student_id: id, subject, topic, exam, assessment_date: date, score: nums.score });
    }
  });
  return { students: [...students.values()], assessments: [...assessments.values()], topicScores: [...topicScores.values()], errors };
}
