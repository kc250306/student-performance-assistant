import Link from "next/link";
import { getDataset } from "@/lib/data";
import { analyzeAll, classSummary, type StudentAnalysis } from "@/lib/analysis";
import { listInsights, listReviews } from "@/lib/store";
import { Kpi, RiskBadge } from "@/components/ui";
import { DistributionChart, SubjectAverageChart, TrendChart } from "@/components/charts";

export const dynamic = "force-dynamic";

function StudentList({ title, hint, rows, metric }: { title: string; hint: string; rows: StudentAnalysis[]; metric: (a: StudentAnalysis) => React.ReactNode }) {
  return (
    <div className="card">
      <div className="card-head"><h2>{title}</h2><span className="badge b-neutral">{rows.length}</span></div>
      <p className="small muted">{hint}</p>
      {rows.length === 0 ? <div className="note">None</div> : (
        <table>
          <tbody>
            {rows.slice(0, 8).map((a) => (
              <tr key={a.student.id}><td><Link href={`/students/${a.student.id}`}>{a.student.name}</Link></td><td className="num small">{metric(a)}</td></tr>
            ))}
          </tbody>
        </table>
      )}
      {rows.length > 8 ? <p className="small muted" style={{ marginTop: 6 }}><Link href="/students">+{rows.length - 8} more</Link></p> : null}
    </div>
  );
}

export default async function FacultyPage() {
  const all = analyzeAll(await getDataset());
  const c = classSummary(all);
  const [insights, reviews] = await Promise.all([listInsights(50), listReviews()]);
  const names = Object.fromEntries(all.map((a) => [a.student.id, a.student.name]));
  const reviewFor = (id: number | string) => reviews.find((r) => String(r.insight_id) === String(id));
  const latestPerStudent = insights.filter((i, k) => insights.findIndex((j) => j.student_id === i.student_id) === k);

  return (
    <>
      <div className="page-head">
        <div><h1>Faculty dashboard</h1><p className="sub">Class performance, students who need attention, and recommendations awaiting review.</p></div>
      </div>

      <div className="grid g4">
        <Kpi label="Overall class performance" value={`${c.overall}%`} hint={`${c.students} students`} />
        <Kpi label="Average attendance" value={`${c.attendance}%`} hint={`${c.lowAttendance.length} below 75% in a subject`} />
        <Kpi label="Requiring academic attention" value={c.risk.high} hint={`${c.risk.medium} medium, ${c.risk.low} low risk`} />
        <Kpi label="Showing improvement" value={c.improving.length} hint={`${c.declining.length} declining`} />
      </div>

      <div className="grid g3 section">
        <div className="card">
          <h2>Subject-wise class performance</h2>
          <SubjectAverageChart data={c.perSubject.map((s) => ({ subject: s.subject, average: s.average, latest: s.latest }))} />
        </div>
        <div className="card">
          <h2>Class average by exam</h2>
          <TrendChart data={c.byExam.map((e) => ({ exam: e.exam, "Class average": e.average }))} series={["Class average"]} height={240} />
        </div>
        <div className="card">
          <h2>Performance distribution</h2>
          <DistributionChart data={[
            { name: "Strong", count: c.levelCounts.Strong, color: "var(--st-good)" },
            { name: "Good", count: c.levelCounts.Good, color: "var(--series-1)" },
            { name: "Needs attention", count: c.levelCounts["Needs attention"], color: "var(--st-warn)" },
            { name: "Critical", count: c.levelCounts.Critical, color: "var(--st-crit)" },
          ]} />
        </div>
      </div>

      <div className="card section">
        <h2>Subject analysis</h2>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Subject</th><th className="num">Average</th><th className="num">Latest exam</th><th className="num">Attendance</th><th className="num">Critical students</th><th>Most common weak topics</th></tr></thead>
            <tbody>
              {c.perSubject.map((s) => (
                <tr key={s.subject}>
                  <td><strong>{s.subject}</strong></td><td className="num">{s.average}%</td><td className="num">{s.latest}%</td><td className="num">{s.attendance}%</td><td className="num">{s.critical}</td>
                  <td className="small">{s.weakTopicCounts.slice(0, 3).map(([t, n]) => `${t} (${n})`).join(", ") || "None"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid g4 section">
        <StudentList title="Requiring attention" hint="High risk from scores, attendance or decline." rows={c.needsAttention} metric={(a) => <RiskBadge level={a.risk.level} />} />
        <StudentList title="Additional support" hint="Overall score below 50%." rows={c.additionalSupport} metric={(a) => `${a.overall}%`} />
        <StudentList title="Showing improvement" hint="Rising by 2.5+ points per exam." rows={c.improving} metric={(a) => <span style={{ color: "var(--good)" }}>{a.overallFirst}% → {a.overallLatest}%</span>} />
        <StudentList title="Declining" hint="Falling by 2.5+ points per exam." rows={c.declining} metric={(a) => <span style={{ color: "var(--bad)" }}>{a.overallFirst}% → {a.overallLatest}%</span>} />
      </div>

      <div className="card section">
        <div className="card-head"><h2>Recommendation review queue</h2><span className="small muted">The system suggests, faculty decide.</span></div>
        {latestPerStudent.length === 0 ? (
          <div className="note">No recommendations generated yet. Open a student and click Generate recommendations, then review it here or on the student page.</div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead><tr><th>Student</th><th>Generated</th><th>Engine</th><th>Top priority</th><th>Review</th></tr></thead>
              <tbody>
                {latestPerStudent.map((i) => {
                  const r = reviewFor(i.id);
                  const top = [...i.payload.recommendations].sort((x, y) => x.priority - y.priority)[0];
                  return (
                    <tr key={String(i.id)}>
                      <td><Link href={`/students/${i.student_id}`}>{names[i.student_id] ?? i.student_id}</Link></td>
                      <td className="small">{new Date(i.created_at).toLocaleString()}</td>
                      <td><span className={`badge ${i.source === "claude" ? "b-info" : "b-neutral"}`}>{i.source === "claude" ? "Claude" : "Rules"}</span></td>
                      <td className="small">{top ? `${top.subject}: ${top.issue}` : "None"}</td>
                      <td>{r ? <span className={`badge ${r.status === "approved" ? "b-good" : r.status === "rejected" ? "b-bad" : "b-warn"}`}>{r.status}</span> : <span className="badge b-neutral">pending</span>}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
