import Link from "next/link";
import { notFound } from "next/navigation";
import { loadAnalysis } from "@/lib/student";
import { Delta, Stats } from "@/components/ui";
import { SubjectVsClassChart, TrendChart } from "@/components/charts";

export const dynamic = "force-dynamic";

export default async function StudentOverview({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const a = await loadAnalysis(id);
  if (!a) notFound();
  const exams = a.subjects[0].exams.map((e) => e.exam);
  const trendData = exams.map((exam, i) => ({ exam, ...Object.fromEntries(a.subjects.map((s) => [s.subject, s.exams[i]?.score ?? 0])) }));
  const change = a.overallPrevious === null ? null : Math.round((a.overallLatest - a.overallPrevious) * 10) / 10;
  const flags = a.risk.flags;

  return (
    <>
      <Stats items={[
        { label: "Overall", value: `${a.overall}%`, hint: <>Latest exam {a.overallLatest}% (<Delta value={change} />)</> },
        { label: "Strongest subject", value: a.strongest.subject, hint: `${a.strongest.average}% average` },
        { label: "Weakest subject", value: a.weakest.subject, hint: `${a.weakest.average}% average` },
        { label: "Attendance", value: `${a.attendanceAverage}%`, hint: `${a.topicsCompleted} of ${a.topicsTotal} topics completed` },
      ]} />

      <p className="lede">{a.keyObservation}</p>

      <div className="grid g2 block" style={{ marginTop: 36 }}>
        <div className="card">
          <h2>Compared with the class</h2>
          <SubjectVsClassChart data={a.subjects.map((s) => ({ subject: s.subject, student: s.average, classAvg: s.classAverage }))} />
        </div>
        <div className="card">
          <h2>Across the four internal exams</h2>
          <TrendChart data={trendData} series={a.subjects.map((s) => s.subject)} />
          <p className="small muted" style={{ marginTop: 8, marginBottom: 0 }}>{a.progressSummary}</p>
        </div>
      </div>

      <div className="block">
        <div className="block-head">
          <h2>What needs attention</h2>
          {a.priorities.length ? <span className="small muted">Suggested order: {a.priorities.join(" → ")}</span> : null}
        </div>
        <div className="card">
          {flags.length === 0 ? <p className="muted" style={{ margin: 0 }}>Nothing flagged. Scores and attendance are above every threshold.</p> : flags.map((f, i) => (
            <div className="flag" key={i}>
              <span className={`sev ${f.severity === "high" ? "t-bad" : f.severity === "medium" ? "t-warn" : "muted"}`}>{f.severity[0].toUpperCase() + f.severity.slice(1)}</span>
              <span>{f.message}</span>
            </div>
          ))}
        </div>
        <p style={{ marginTop: 16 }}><Link href={`/students/${id}/plan`}>Make a study plan for {a.student.name.split(" ")[0]} →</Link></p>
      </div>
    </>
  );
}
