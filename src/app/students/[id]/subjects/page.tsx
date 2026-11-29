import { notFound } from "next/navigation";
import { loadAnalysis } from "@/lib/student";
import { Bar, colorFor, Delta, LevelBadge, TrendBadge } from "@/components/ui";
import { TrendChart } from "@/components/charts";

export const dynamic = "force-dynamic";
export const metadata = { title: "Subjects" };

export default async function StudentSubjects({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const a = await loadAnalysis(id);
  if (!a) notFound();
  const exams = a.subjects[0].exams.map((e) => e.exam);
  const attendanceData = exams.map((exam, i) => ({ exam, ...Object.fromEntries(a.subjects.map((s) => [s.subject, s.exams[i]?.attendance ?? 0])) }));

  return (
    <>
      <div className="card">
        <div className="card-head"><h2>Subject by subject</h2><span className="small muted">Exam score = 70% internal + 30% assignment</span></div>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Subject</th><th>Average</th><th className="num">Class</th><th className="num">Latest</th><th className="num">Change</th><th>Trend</th><th className="num">Attendance</th><th className="num">Practice</th><th>Level</th></tr></thead>
            <tbody>
              {a.subjects.map((s, i) => (
                <tr key={s.subject}>
                  <td style={{ whiteSpace: "nowrap" }}><span className="dot" style={{ background: colorFor(s.subject, i) }} />{s.subject}</td>
                  <td style={{ minWidth: 150 }}><div className="row" style={{ gap: 10, alignItems: "center", flexWrap: "nowrap" }}><span className="num" style={{ width: 46 }}>{s.average}%</span><div style={{ flex: 1 }}><Bar value={s.average} color={colorFor(s.subject, i)} /></div></div></td>
                  <td className="num muted">{s.classAverage}%</td>
                  <td className="num">{s.latest}%</td>
                  <td className="num"><Delta value={s.change} /></td>
                  <td><TrendBadge trend={s.trend} /></td>
                  <td className={`num ${s.attendanceLatest < 75 ? "t-bad" : ""}`}>{s.attendanceLatest}%</td>
                  <td className="num">{s.practiceAttempts}<span className="muted"> tries{s.practiceAverage !== null ? `, ${s.practiceAverage}%` : ""}</span></td>
                  <td><LevelBadge level={s.level} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card section">
        <div className="card-head"><h2>Attendance over time</h2><span className="small muted">Below 75% is flagged</span></div>
        <TrendChart data={attendanceData} series={a.subjects.map((s) => s.subject)} height={250} />
      </div>
    </>
  );
}
