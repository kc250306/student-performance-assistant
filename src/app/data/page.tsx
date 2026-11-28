import { getDataset } from "@/lib/data";
import { supabaseConfigured } from "@/lib/supabase";
import { CSV_HEADER } from "@/lib/csv";
import ImportForm from "@/components/ImportForm";

export const dynamic = "force-dynamic";

export default async function DataPage() {
  const ds = await getDataset();
  const subjects = [...new Set(ds.assessments.map((a) => a.subject))];
  const exams = [...new Set(ds.assessments.map((a) => `${a.exam} (${a.assessment_date})`))];
  const sample = ds.assessments.slice(0, 8);
  return (
    <>
      <div className="page-head">
        <div><h1>Student academic data</h1><p className="sub">Module 1: add, import, view and export academic records. History is kept per exam date.</p></div>
        <a className="btn btn-primary" href="/students.csv" download>Download sample dataset (CSV)</a>
      </div>

      <div className="grid g4">
        <div className="card kpi"><div className="label">Source</div><div className="value" style={{ fontSize: 20 }}>{ds.source === "supabase" ? "Supabase" : "Bundled sample"}</div></div>
        <div className="card kpi"><div className="label">Students</div><div className="value">{ds.students.length}</div></div>
        <div className="card kpi"><div className="label">Exam records</div><div className="value">{ds.assessments.length}</div><div className="hint">{subjects.length} subjects × {exams.length} exams</div></div>
        <div className="card kpi"><div className="label">Topic scores</div><div className="value">{ds.topicScores.length}</div><div className="hint">{ds.topicProgress.length} topic progress rows</div></div>
      </div>

      <div className="grid g2 section">
        <div className="card">
          <h2>Import records (CSV)</h2>
          <p className="small muted">One row per student, subject, exam and topic. Existing records with the same keys are updated, so re-importing a newer exam adds to the history.</p>
          <ImportForm supabase={supabaseConfigured()} />
          <p className="small" style={{ marginTop: 12 }}><strong>Columns:</strong> <code>{CSV_HEADER.join(", ")}</code></p>
          <p className="small muted">internal_marks out of 50, assignment_marks out of 20, attendance_pct and topic_score out of 100, dates as YYYY-MM-DD.</p>
        </div>
        <div className="card">
          <h2>What the dataset contains</h2>
          <ul className="list small">
            <li><strong>Student details:</strong> ID, name, course, semester</li>
            <li><strong>Academic details:</strong> {subjects.join(", ")}; exams {exams.join(", ")}</li>
            <li><strong>Assessment:</strong> internal exam marks and assignment marks per exam</li>
            <li><strong>Attendance:</strong> subject-wise attendance % at each exam date</li>
            <li><strong>Learning progress:</strong> topics completed and pending</li>
            <li><strong>Study activity:</strong> practice attempts and practice scores</li>
          </ul>
          <p className="small muted">The 50 sample students cover high performers, average students, students needing support, low attendance, improving, declining, and mixed strengths (strong in one subject, weak in another).</p>
        </div>
      </div>

      <div className="card section">
        <h2>Sample of exam records</h2>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Student</th><th>Subject</th><th>Exam</th><th>Date</th><th className="num">Internal (/50)</th><th className="num">Assignment (/20)</th><th className="num">Attendance</th></tr></thead>
            <tbody>
              {sample.map((a, i) => (
                <tr key={i}><td>{a.student_id}</td><td>{a.subject}</td><td>{a.exam}</td><td>{a.assessment_date}</td><td className="num">{a.internal_marks}</td><td className="num">{a.assignment_marks}</td><td className="num">{a.attendance_pct}%</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
