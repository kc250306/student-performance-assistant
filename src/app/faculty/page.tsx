import { loadClass } from "@/lib/cohort";
import { colorFor, Stats } from "@/components/ui";
import { DistributionChart, SubjectAverageChart, TrendChart } from "@/components/charts";

export const dynamic = "force-dynamic";

export default async function FacultyOverview() {
  const { c } = await loadClass();
  return (
    <>
      <Stats items={[
        { label: "Class average", value: `${c.overall}%`, hint: `${c.students} students` },
        { label: "Attendance", value: `${c.attendance}%`, hint: `${c.lowAttendance.length} below 75% in a subject` },
        { label: "Need attention", value: c.risk.high, hint: `${c.risk.medium} medium, ${c.risk.low} low risk` },
        { label: "Improving", value: c.improving.length, hint: `${c.declining.length} declining` },
      ]} />

      <div className="grid g2 block" style={{ marginTop: 36 }}>
        <div className="card">
          <h2>Subjects</h2>
          <SubjectAverageChart data={c.perSubject.map((s) => ({ subject: s.subject, average: s.average, latest: s.latest }))} />
        </div>
        <div className="card">
          <h2>How students are spread</h2>
          <DistributionChart data={[
            { name: "Strong", count: c.levelCounts.Strong, color: "var(--st-good)" },
            { name: "Good", count: c.levelCounts.Good, color: "var(--series-1)" },
            { name: "Needs attention", count: c.levelCounts["Needs attention"], color: "var(--st-warn)" },
            { name: "Critical", count: c.levelCounts.Critical, color: "var(--st-crit)" },
          ]} />
        </div>
      </div>

      <div className="block">
        <div className="block-head"><h2>Subject breakdown</h2></div>
        <div className="card">
          <div className="table-wrap">
            <table>
              <thead><tr><th>Subject</th><th className="num">Average</th><th className="num">Latest exam</th><th className="num">Attendance</th><th className="num">Critical</th><th>Topics most often weak</th></tr></thead>
              <tbody>
                {c.perSubject.map((s, i) => (
                  <tr key={s.subject}>
                    <td style={{ whiteSpace: "nowrap" }}><span className="dot" style={{ background: colorFor(s.subject, i) }} />{s.subject}</td>
                    <td className="num">{s.average}%</td><td className="num">{s.latest}%</td><td className="num">{s.attendance}%</td><td className="num">{s.critical}</td>
                    <td className="muted">{s.weakTopicCounts.slice(0, 3).map(([t, n]) => `${t} (${n})`).join(", ") || "None"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="block">
        <div className="block-head"><h2>Class average by exam</h2></div>
        <div className="card">
          <TrendChart data={c.byExam.map((e) => ({ exam: e.exam, "Class average": e.average }))} series={["Class average"]} height={220} />
        </div>
      </div>
    </>
  );
}
