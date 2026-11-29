import Link from "next/link";
import { loadClass } from "@/lib/cohort";
import { colorFor, Stats } from "@/components/ui";

export const dynamic = "force-dynamic";

const STEPS = [
  ["Collect", "Marks, attendance, assignments and topic scores for every internal exam."],
  ["Analyse", "Subject averages, trends across exams and comparison with the class."],
  ["Find gaps", "Weak topics and risk signals, each with the numbers that caused it."],
  ["Plan", "Priorities, practice and a weekly timetable sized to the student's hours."],
  ["Track", "Compare exams over time to see whether the plan is working."],
];

export default async function Home() {
  const { ds, all, c } = await loadClass();
  // Two students with almost the same overall score but different weakest subjects.
  const pairs = all.flatMap((a) => all.filter((b) => b.student.id > a.student.id && Math.abs(a.overall - b.overall) < 4 && a.weakest.subject !== b.weakest.subject && a.weakest.average < 50 && b.weakest.average < 50).map((b) => [a, b] as const));
  const pair = pairs.sort((x, y) => Math.abs(x[0].overall - x[1].overall) - Math.abs(y[0].overall - y[1].overall))[0];
  return (
    <>
      <div style={{ maxWidth: 720, margin: "12px 0 40px" }}>
        <h1 style={{ fontSize: "clamp(34px, 5vw, 46px)", marginBottom: 14 }}>Know why a student is struggling, and what to study next.</h1>
        <p className="sub" style={{ fontSize: 17, marginBottom: 24 }}>Marks, attendance and topic scores turned into a clear plan for each student, with the reasons behind every suggestion. Faculty review each plan before it is used.</p>
        <div className="row">
          <Link className="btn btn-primary" href="/students">Find a student</Link>
          <Link className="btn" href="/faculty">Faculty view</Link>
        </div>
      </div>

      <Stats items={[
        { label: "Students", value: c.students, hint: `${ds.assessments.length} exam records` },
        { label: "Class average", value: `${c.overall}%`, hint: `Attendance ${c.attendance}%` },
        { label: "Need attention", value: c.risk.high, hint: `${c.risk.medium} more at medium risk` },
        { label: "Improving", value: c.improving.length, hint: `${c.declining.length} declining` },
      ]} />

      {pair ? (
        <div className="block" style={{ marginTop: 64 }}>
          <div className="block-head">
            <h2>Same score, different needs</h2>
            <span className="small muted">A report card shows these two as equal. Their plans are not.</span>
          </div>
          <div className="grid g2">
            {pair.map((s) => (
              <Link href={`/students/${s.student.id}`} className="card" key={s.student.id} style={{ color: "inherit", display: "block", textDecoration: "none" }}>
                <div className="card-head" style={{ marginBottom: 16 }}>
                  <h3 style={{ margin: 0, fontSize: 17 }}>{s.student.name}</h3>
                  <span style={{ fontSize: 20, fontVariantNumeric: "tabular-nums" }}>{s.overall}%</span>
                </div>
                {s.subjects.map((sub, i) => (
                  <div key={sub.subject} className="row small" style={{ alignItems: "center", flexWrap: "nowrap", gap: 12, marginBottom: 8 }}>
                    <span style={{ width: 128, flex: "none" }} className={sub.subject === s.weakest.subject ? "t-bad" : "muted"}>{sub.subject}</span>
                    <div className="bar" style={{ flex: 1 }}><span style={{ width: `${sub.average}%`, background: sub.subject === s.weakest.subject ? "var(--crit)" : colorFor(sub.subject, i) }} /></div>
                    <span className="num" style={{ width: 36 }}>{Math.round(sub.average)}</span>
                  </div>
                ))}
                <p className="small muted" style={{ marginTop: 14, marginBottom: 0 }}>{s.keyObservation}</p>
              </Link>
            ))}
          </div>
        </div>
      ) : null}

      <div className="block" style={{ marginTop: 64 }}>
        <div className="block-head"><h2>How it works</h2><Link className="small" href="/methodology">The full method →</Link></div>
        <div className="steps">
          {STEPS.map(([t, d], i) => (
            <div className="step" key={t}><div className="n">{i + 1}</div><strong>{t}</strong><p className="small muted" style={{ margin: 0 }}>{d}</p></div>
          ))}
        </div>
      </div>
    </>
  );
}
