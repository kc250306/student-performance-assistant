import Link from "next/link";
import { notFound } from "next/navigation";
import { getDataset } from "@/lib/data";
import { analyzeStudent } from "@/lib/analysis";
import { claudeConfigured } from "@/lib/ai/claude";
import { latestInsight, listReviews } from "@/lib/store";
import { Bar, colorFor, Delta, Kpi, LevelBadge, RiskBadge, TrendBadge } from "@/components/ui";
import { SubjectVsClassChart, TopicBarChart, TrendChart } from "@/components/charts";
import AIPanel from "@/components/AIPanel";
import ChatBox from "@/components/ChatBox";
import QuizPanel from "@/components/QuizPanel";

export const dynamic = "force-dynamic";

export default async function StudentPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const ds = await getDataset();
  const a = analyzeStudent(ds, id);
  if (!a) notFound();
  const [insight, reviews] = await Promise.all([latestInsight(id), listReviews(id)]);

  const exams = a.subjects[0].exams.map((e) => e.exam);
  const trendData = exams.map((exam, i) => ({ exam, ...Object.fromEntries(a.subjects.map((s) => [s.subject, s.exams[i]?.score ?? 0])) }));
  const attendanceData = exams.map((exam, i) => ({ exam, ...Object.fromEntries(a.subjects.map((s) => [s.subject, s.exams[i]?.attendance ?? 0])) }));
  const idx = ds.students.findIndex((s) => s.id === id);
  const aiOn = claudeConfigured();
  const prev = ds.students[idx - 1]?.id, next = ds.students[idx + 1]?.id;

  return (
    <>
      <div className="page-head">
        <div>
          <div className="eyebrow"><Link href="/students" style={{ color: "inherit" }}>Students</Link> / {a.student.id}</div>
          <h1>{a.student.name}</h1>
          <p className="sub">{a.student.course} · Semester {a.student.semester}</p>
          <div className="row" style={{ gap: 6, marginTop: 10 }}><RiskBadge level={a.risk.level} /><TrendBadge trend={a.overallTrend} slope={a.overallSlope} /></div>
        </div>
        <div className="row">
          {prev ? <Link className="btn" href={`/students/${prev}`}>← Prev</Link> : null}
          {next ? <Link className="btn" href={`/students/${next}`}>Next →</Link> : null}
        </div>
      </div>

      <div className="grid g4">
        <Kpi label="Overall academic performance" value={`${a.overall}%`} hint={<>Latest exam {a.overallLatest}% (<Delta value={a.overallPrevious === null ? null : Math.round((a.overallLatest - a.overallPrevious) * 10) / 10} /> vs previous)</>} />
        <Kpi label="Strongest subject" value={a.strongest.subject} hint={`${a.strongest.average}% average`} />
        <Kpi label="Weakest subject" value={a.weakest.subject} hint={`${a.weakest.average}% average`} />
        <Kpi label="Attendance / topics done" value={`${a.attendanceAverage}%`} hint={`${a.topicsCompleted} of ${a.topicsTotal} topics completed`} />
      </div>

      <div className="callout section"><strong>Key observation.</strong> {a.keyObservation}</div>

      <div className="grid g2 section">
        <div className="card">
          <div className="card-head"><h2>Subject-wise performance vs class</h2></div>
          <SubjectVsClassChart data={a.subjects.map((s) => ({ subject: s.subject, student: s.average, classAvg: s.classAverage }))} />
        </div>
        <div className="card">
          <div className="card-head"><h2>Progress across internal exams</h2></div>
          <TrendChart data={trendData} series={a.subjects.map((s) => s.subject)} />
          <p className="small muted">{a.progressSummary}</p>
        </div>
      </div>

      <div className="card section">
        <div className="card-head"><h2>Subject details</h2><span className="small muted">Score = 70% internal + 30% assignment</span></div>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Subject</th><th>Average</th><th className="num">Class avg</th><th className="num">Latest</th><th className="num">Change</th><th>Trend</th><th className="num">Attendance</th><th className="num">Practice</th><th>Assessment</th></tr></thead>
            <tbody>
              {a.subjects.map((s, i) => (
                <tr key={s.subject}>
                  <td style={{ whiteSpace: "nowrap" }}><span className="dot" style={{ background: colorFor(s.subject, i) }} /><strong>{s.subject}</strong></td>
                  <td style={{ minWidth: 140 }}><div className="row" style={{ gap: 8, alignItems: "center", flexWrap: "nowrap" }}><span className="num" style={{ width: 44 }}>{s.average}%</span><div style={{ flex: 1 }}><Bar value={s.average} color={colorFor(s.subject, i)} /></div></div></td>
                  <td className="num muted">{s.classAverage}%</td>
                  <td className="num">{s.latest}%</td>
                  <td className="num"><Delta value={s.change} /></td>
                  <td><TrendBadge trend={s.trend} /></td>
                  <td className="num" style={{ color: s.attendanceLatest < 75 ? "var(--bad)" : undefined }}>{s.attendanceLatest}%</td>
                  <td className="num">{s.practiceAttempts}{s.practiceAverage !== null ? <span className="muted"> · {s.practiceAverage}%</span> : null}</td>
                  <td><LevelBadge level={s.level} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid g2 section">
        <div className="card">
          <div className="card-head"><h2>Risk indicators</h2><RiskBadge level={a.risk.level} /></div>
          {a.risk.flags.length === 0 ? <div className="note">No risk indicators. Performance and attendance are above all thresholds.</div> : a.risk.flags.map((f, i) => (
            <div className="flag" key={i}>
              <span className={`badge ${f.severity === "high" ? "b-bad" : f.severity === "medium" ? "b-warn" : "b-neutral"}`}>{f.severity}</span>
              <span className="small">{f.message}</span>
            </div>
          ))}
          {a.priorities.length ? <p className="small" style={{ marginTop: 10 }}><strong>Suggested priority order:</strong> {a.priorities.join(" → ")}</p> : null}
        </div>
        <div className="card">
          <div className="card-head"><h2>Attendance trend</h2></div>
          <TrendChart data={attendanceData} series={a.subjects.map((s) => s.subject)} height={230} />
        </div>
      </div>

      <div className="card section">
        <div className="card-head"><h2>Topic-level performance</h2><span className="small muted"><span className="dot" style={{ background: "var(--crit)" }} />Weak topic, below 50%</span></div>
        <div className="grid g2">
          {a.subjects.map((s) => (
            <div key={s.subject}>
              <h3><span className="dot" style={{ background: colorFor(s.subject) }} />{s.subject}</h3>
              <TopicBarChart data={s.topics.map((t) => ({ topic: t.topic, average: t.average }))} />
              <div className="table-wrap plain-table">
                <table>
                  <thead><tr><th>Topic</th><th className="num">First</th><th className="num">Latest</th><th className="num">Change</th><th>Status</th></tr></thead>
                  <tbody>
                    {s.topics.map((t) => (
                      <tr key={t.topic}>
                        <td>{t.topic}</td><td className="num">{t.first}%</td><td className="num">{t.latest}%</td><td className="num"><Delta value={t.change} /></td>
                        <td><span className={`badge ${t.status === "completed" ? "b-good" : "b-warn"}`}>{t.status}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="section">
        <AIPanel studentId={id} initial={insight} initialReviews={reviews} aiEnabled={aiOn} />
      </div>

      {aiOn ? <div className="grid g2 section">
        <ChatBox studentId={id} name={a.student.name} />
        <QuizPanel studentId={id} subjects={a.subjects.map((s) => s.subject)} defaultSubject={a.priorities[0] ?? a.weakest.subject} />
      </div> : null}
    </>
  );
}
