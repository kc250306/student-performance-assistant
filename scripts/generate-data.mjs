// Deterministic generator for the 50-student sample dataset.
// Outputs: src/data/dataset.json, supabase/seed.sql, data/students.csv
import fs from "node:fs";
import path from "node:path";

let seed = 20261128;
const rand = () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
const gauss = () => { let u = 0, v = 0; while (u === 0) u = rand(); v = rand(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
const r1 = (x) => Math.round(x * 10) / 10;
const pick = (a) => a[Math.floor(rand() * a.length)];

const SUBJECTS = {
  Mathematics: ["Calculus", "Linear Algebra", "Differential Equations", "Probability"],
  Physics: ["Mechanics", "Thermodynamics", "Optics", "Electromagnetism"],
  Chemistry: ["Organic Chemistry", "Inorganic Chemistry", "Physical Chemistry", "Chemical Bonding"],
  "Computer Science": ["Programming in C", "Data Structures", "Databases", "Computer Networks"],
};
const SUBJ = Object.keys(SUBJECTS);
const EXAMS = [
  { name: "Internal 1", date: "2026-08-14" },
  { name: "Internal 2", date: "2026-09-11" },
  { name: "Internal 3", date: "2026-10-16" },
  { name: "Internal 4", date: "2026-11-20" },
];
const FIRST = ["Aarav","Vivaan","Aditya","Vihaan","Arjun","Sai","Reyansh","Ayaan","Krishna","Ishaan","Shaurya","Atharv","Kabir","Rohan","Dhruv","Kunal","Harsh","Yash","Nikhil","Pranav","Rahul","Siddharth","Manav","Varun","Aryan","Ananya","Diya","Aadhya","Saanvi","Myra","Kiara","Pari","Anika","Navya","Riya","Ira","Meera","Tara","Kavya","Sneha","Pooja","Neha","Isha","Aditi","Shreya","Simran","Nisha","Priya","Jiya","Tanvi"];
const LAST = ["Sharma","Verma","Gupta","Singh","Patel","Reddy","Iyer","Nair","Mehta","Joshi","Chauhan","Kapoor","Malhotra","Bansal","Agarwal","Mishra","Pandey","Rao","Das","Bhat","Kulkarni","Desai","Saxena","Thakur","Chandra"];

// profile: [count, base mean, spread, per-exam drift, attendance mean]
const PROFILES = [
  ["high_performer", 8, 84, 5, 0.5, 92],
  ["average", 10, 63, 6, 0, 84],
  ["needs_support", 7, 40, 6, 0, 78],
  ["low_attendance", 6, 52, 7, -1, 63],
  ["improving", 7, 46, 6, 6.5, 85],
  ["declining", 6, 76, 6, -6.5, 80],
  ["mixed", 6, 0, 0, 0, 85],
];

const students = [], assessments = [], topicScores = [], topicProgress = [], studyActivity = [];
let n = 0;
const usedNames = new Set();
for (const [profile, count, mean, spread, drift, attMean] of PROFILES) {
  for (let k = 0; k < count; k++) {
    n++;
    const id = `STU${String(n).padStart(3, "0")}`;
    let name; do { name = `${pick(FIRST)} ${pick(LAST)}`; } while (usedNames.has(name)); usedNames.add(name);
    students.push({ id, name, course: "B.Sc. (PCM + Computer Science)", semester: 3, profile });
    // subject base ability
    const base = {};
    for (const s of SUBJ) base[s] = mean + gauss() * spread;
    if (profile === "mixed") {
      const strong = SUBJ[k % 4], weak = SUBJ[(k + 1) % 4];
      for (const s of SUBJ) base[s] = 62 + gauss() * 5;
      base[strong] = 86 + gauss() * 3; base[weak] = 38 + gauss() * 4;
    }
    // one or two weak topics per subject for realism
    for (const s of SUBJ) {
      const topics = SUBJECTS[s];
      const topicOffset = topics.map(() => gauss() * 6);
      const weakIdx = Math.floor(rand() * 4);
      topicOffset[weakIdx] -= 10 + rand() * 10;
      const att0 = clamp(attMean + gauss() * 4 + (profile === "low_attendance" ? gauss() * 4 : 0), 45, 99);
      const attDrift = profile === "declining" ? -2.5 : profile === "improving" ? 1.5 : gauss() * 0.8;
      const subjDrift = drift + gauss() * 1.2;
      EXAMS.forEach((ex, e) => {
        const level = base[s] + subjDrift * e;
        const tScores = topics.map((t, i) => r1(clamp(level + topicOffset[i] + gauss() * 5, 5, 100)));
        tScores.forEach((sc, i) => topicScores.push({ student_id: id, subject: s, topic: topics[i], exam: ex.name, assessment_date: ex.date, score: sc }));
        const avgTopic = tScores.reduce((a, b) => a + b, 0) / 4;
        const internal = r1(clamp(avgTopic / 2, 0, 50));
        const assignment = r1(clamp((level + gauss() * 7) / 5 + (profile === "low_attendance" ? -1.5 : 0), 0, 20));
        const attendance = r1(clamp(att0 + attDrift * e + gauss() * 1.5, 40, 100));
        assessments.push({ student_id: id, subject: s, exam: ex.name, assessment_date: ex.date, internal_marks: internal, internal_max: 50, assignment_marks: assignment, assignment_max: 20, attendance_pct: attendance });
      });
      // topic progress: weaker students have more pending
      const completeProb = clamp((base[s] + 25) / 110, 0.3, 0.98);
      topics.forEach((t, i) => topicProgress.push({ student_id: id, subject: s, topic: t, status: i === weakIdx && rand() > completeProb ? "pending" : rand() < completeProb ? "completed" : "pending" }));
      const attempts = Math.round(clamp((base[s] - 20) / 6 + gauss() * 2 + (profile === "improving" ? 4 : 0), 0, 25));
      studyActivity.push({ student_id: id, subject: s, practice_attempts: attempts, avg_practice_score: attempts === 0 ? null : r1(clamp(base[s] + subjDrift * 3 + gauss() * 6, 10, 100)), last_activity: attempts === 0 ? null : `2026-11-${String(1 + Math.floor(rand() * 27)).padStart(2, "0")}` });
    }
  }
}

const dataset = { generatedAt: "2026-11-28", subjects: SUBJECTS, exams: EXAMS, students, assessments, topicScores, topicProgress, studyActivity };
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
fs.mkdirSync(path.join(root, "src/data"), { recursive: true });
fs.writeFileSync(path.join(root, "src/data/dataset.json"), JSON.stringify(dataset));

// SQL seed
const q = (v) => v === null || v === undefined ? "null" : typeof v === "number" ? String(v) : `'${String(v).replace(/'/g, "''")}'`;
const ins = (table, rows) => {
  if (!rows.length) return "";
  const cols = Object.keys(rows[0]);
  const chunks = [];
  for (let i = 0; i < rows.length; i += 500) {
    chunks.push(`insert into ${table} (${cols.join(", ")}) values\n` + rows.slice(i, i + 500).map((r) => `(${cols.map((c) => q(r[c])).join(", ")})`).join(",\n") + ";\n");
  }
  return chunks.join("\n");
};
const sql = `-- Seed data: 50 students (generated by scripts/generate-data.mjs)\n-- Run supabase/schema.sql first.\n\n` +
  ins("students", students) + "\n" + ins("assessments", assessments) + "\n" + ins("topic_scores", topicScores) + "\n" + ins("topic_progress", topicProgress) + "\n" + ins("study_activity", studyActivity);
fs.mkdirSync(path.join(root, "supabase"), { recursive: true });
fs.writeFileSync(path.join(root, "supabase/seed.sql"), sql);

// Flat CSV in the brief's field layout: one row per student x subject x exam x topic
const header = ["student_id","student_name","course","semester","subject","exam","internal_marks","assignment_marks","attendance_pct","topic_name","topic_score","assessment_date"];
const sMap = Object.fromEntries(students.map((s) => [s.id, s]));
const aMap = new Map(assessments.map((a) => [`${a.student_id}|${a.subject}|${a.exam}`, a]));
const lines = [header.join(",")];
for (const t of topicScores) {
  const s = sMap[t.student_id], a = aMap.get(`${t.student_id}|${t.subject}|${t.exam}`);
  lines.push([s.id, `"${s.name}"`, `"${s.course}"`, s.semester, `"${t.subject}"`, `"${t.exam}"`, a.internal_marks, a.assignment_marks, a.attendance_pct, `"${t.topic}"`, t.score, t.assessment_date].join(","));
}
fs.mkdirSync(path.join(root, "data"), { recursive: true }); fs.mkdirSync(path.join(root, "public"), { recursive: true });
fs.writeFileSync(path.join(root, "data/students.csv"), lines.join("\n") + "\n");
fs.writeFileSync(path.join(root, "public/students.csv"), lines.join("\n") + "\n");
console.log({ students: students.length, assessments: assessments.length, topicScores: topicScores.length, topicProgress: topicProgress.length, studyActivity: studyActivity.length });
