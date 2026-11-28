import Link from "next/link";
import { getDataset } from "@/lib/data";
import { analyzeAll, classSummary } from "@/lib/analysis";
import { claudeConfigured, MODEL } from "@/lib/ai/claude";
import { colorFor } from "@/components/ui";
import { Kpi } from "@/components/ui";

export const dynamic = "force-dynamic";

const STEPS = [
  ["Student academic data", "Marks · Attendance · Assessments · Topics"],
  ["Academic data analysis", "Performance calculation · Trend analysis"],
  ["Learning gap analysis", "Weak topics · Risk indicators"],
  ["Personalised recommendations", "Learning resources · Practice · Study plans"],
  ["Progress monitoring", "Performance comparison · Improvement tracking"],
];

export default async function Home() {
  const ds = await getDataset();
  const all = analyzeAll(ds);
  const c = classSummary(all);
  // Two students with similar overall scores but different weak subjects (the brief's Student A / Student B example).
  const pairs = all.flatMap((a) => all.filter((b) => b.student.id > a.student.id && Math.abs(a.overall - b.overall) < 4 && a.weakest.subject !== b.weakest.subject && a.weakest.average < 50 && b.weakest.average < 50).map((b) => [a, b] as const));
  const pair = pairs.sort((x, y) => (Math.abs(x[0].overall - x[1].overall) - Math.abs(y[0].overall - y[1].overall)))[0];
  const ai = claudeConfigured();
  return (
    <>
      <div className="page-head" style={{ marginBottom: 32 }}>
        <div>
          <div className="eyebrow">B.Sc. (PCM + Computer Science) · Semester 3</div>
          <h1>From marks to a personal learning plan</h1>
          <p className="sub">See why a student is struggling and what to study next. Built for students and faculty.</p>
        </div>
        <div className="row">
          <Link className="btn" href="/students">Browse students</Link>
          <Link className="btn btn-primary" href="/faculty">Faculty dashboard</Link>
        </div>
      </div>

      <div className="grid g4">
        <Kpi label="Students analysed" value={c.students} hint={`${ds.assessments.length} exam records`} />
        <Kpi label="Class average" value={`${c.overall}%`} hint={`Attendance ${c.attendance}%`} />
        <Kpi label="Need attention" value={c.risk.high} hint={`${c.risk.medium} more at medium risk`} />
        <Kpi label="Improving / declining" value={`${c.improving.length} / ${c.declining.length}`} hint="Across four internal exams" />
      </div>

      {pair ? (
        <>
          <h2 className="section-title">Same score, different needs</h2>
          <div className="grid g2">
            {pair.map((s) => (
              <Link href={`/students/${s.student.id}`} className="card" key={s.student.id} style={{ color: "inherit", display: "block" }}>
                <div className="card-head" style={{ marginBottom: 10 }}>
                  <h3 style={{ margin: 0 }}>{s.student.name}</h3>
                  <span className="kpi"><span className="value" style={{ fontSize: 20, margin: 0 }}>{s.overall}%</span></span>
                </div>
                {s.subjects.map((sub, i) => (
                  <div key={sub.subject} className="row small" style={{ alignItems: "center", flexWrap: "nowrap", gap: 10, marginBottom: 6 }}>
                    <span style={{ width: 120, flex: "none" }} className="muted">{sub.subject}</span>
                    <div className="bar" style={{ flex: 1 }}><span style={{ width: `${sub.average}%`, background: sub.subject === s.weakest.subject ? "var(--crit)" : colorFor(sub.subject, i) }} /></div>
                    <span className="num" style={{ width: 40 }}>{Math.round(sub.average)}%</span>
                  </div>
                ))}
                <p className="small muted" style={{ marginTop: 10, marginBottom: 0 }}>{s.keyObservation}</p>
              </Link>
            ))}
          </div>
          <p className="small muted" style={{ marginTop: 10 }}>A report card shows these two students as nearly identical. The assistant gives them different plans.</p>
        </>
      ) : null}

      <h2 className="section-title">How it works</h2>
      <div className="steps">
        {STEPS.map(([t, d], i) => (
          <div className="step" key={t}><div className="n">{String(i + 1).padStart(2, "0")}</div><strong>{t}</strong><p className="small muted" style={{ margin: 0 }}>{d}</p></div>
        ))}
      </div>

      <div className="grid g2" style={{ marginTop: 40 }}>
        <div className="card">
          <h2>System status</h2>
          <div className="flag"><span className="small muted" style={{ width: 110 }}>Data source</span><span className={`badge ${ds.source === "supabase" ? "b-good" : "b-neutral"}`}>{ds.source === "supabase" ? "Supabase" : "Bundled sample dataset"}</span></div>
          <div className="flag"><span className="small muted" style={{ width: 110 }}>Engine</span><span className={`badge ${ai ? "b-info" : "b-good"}`}>{ai ? `Claude (${MODEL})` : "Rule-based recommendations"}</span></div>
        </div>
        <div className="card">
          <h2>Built with</h2>
          <p className="small muted">Next.js (React + TypeScript) for frontend and API, Supabase (Postgres) for data, Recharts for charts, Vercel for hosting.</p>
          <p className="small" style={{ margin: 0 }}><Link href="/methodology">How recommendations are generated →</Link></p>
        </div>
      </div>
    </>
  );
}
