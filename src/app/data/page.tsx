import { getDataset } from "@/lib/data";
import { supabaseConfigured } from "@/lib/supabase";
import { CSV_HEADER } from "@/lib/csv";
import ImportForm from "@/components/ImportForm";
import { Stats } from "@/components/ui";

export const metadata = { title: "Data" };

export const dynamic = "force-dynamic";

export default async function DataPage() {
  const ds = await getDataset();
  const subjects = [...new Set(ds.assessments.map((a) => a.subject))];
  const exams = [...new Set(ds.assessments.map((a) => `${a.exam} (${a.assessment_date})`))];
  const sample = [...ds.assessments].sort((a, b) => b.assessment_date.localeCompare(a.assessment_date) || a.student_id.localeCompare(b.student_id)).slice(0, 8);
  const lastExam = sample[0]?.assessment_date;
  return (
    <>
      <div className="page-head">
        <div><h1>Data</h1><p className="sub">The records behind every chart and plan. Import new exam results or export everything as a spreadsheet.</p></div>
        <a className="btn" href="/api/export" download>Export CSV</a>
      </div>

      <Stats items={[
        { label: "Students", value: ds.students.length },
        { label: "Exam records", value: ds.assessments.length.toLocaleString("en-IN"), hint: `${subjects.length} subjects × ${exams.length} exams` },
        { label: "Topic scores", value: ds.topicScores.length.toLocaleString("en-IN") },
        { label: "Last exam", value: lastExam ? new Date(lastExam).toLocaleDateString("en-IN", { day: "numeric", month: "short" }) : "None", hint: lastExam ? new Date(lastExam).getFullYear() : undefined },
      ]} />

      <div className="grid g2 block" style={{ marginTop: 36 }}>
        <div className="card">
          <h2>Import exam results</h2>
          <p className="small muted">Upload a CSV with one row per student, subject, exam and topic. Rows that match an existing record update it, so a newer exam adds to the history.</p>
          <ImportForm canSave={supabaseConfigured()} />
          <details className="more-info">
            <summary>Column format</summary>
            <p className="small" style={{ marginTop: 10 }}><code>{CSV_HEADER.join(", ")}</code></p>
            <p className="small muted" style={{ margin: 0 }}>Internal marks out of 50, assignment marks out of 20, attendance and topic score out of 100, dates as YYYY-MM-DD.</p>
          </details>
        </div>
        <div className="card">
          <h2>What is recorded</h2>
          <ul className="list small" style={{ lineHeight: 1.7 }}>
            <li>Student ID, name, course and semester</li>
            <li>Subjects: {subjects.join(", ")}</li>
            <li>Internal exam and assignment marks for each exam</li>
            <li>Attendance per subject at each exam date</li>
            <li>Topics completed or pending, and practice attempts with scores</li>
          </ul>
          <p className="small muted" style={{ marginTop: 12, marginBottom: 0 }}>Exams: {exams.join(", ")}.</p>
        </div>
      </div>

      <div className="block">
        <div className="block-head"><h2>Latest exam records</h2><span className="small muted">{sample.length} of {ds.assessments.length}</span></div>
        <div className="card">
          <div className="table-wrap">
            <table>
              <thead><tr><th>Student</th><th>Subject</th><th>Exam</th><th>Date</th><th className="num">Internal /50</th><th className="num">Assignment /20</th><th className="num">Attendance</th></tr></thead>
              <tbody>
                {sample.map((a, i) => (
                  <tr key={i}><td className="muted">{a.student_id}</td><td>{a.subject}</td><td>{a.exam}</td><td className="muted">{a.assessment_date}</td><td className="num">{a.internal_marks}</td><td className="num">{a.assignment_marks}</td><td className="num">{a.attendance_pct}%</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </>
  );
}
