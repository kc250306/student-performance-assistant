import Link from "next/link";
import { getDataset } from "@/lib/data";
import { analyzeAll, classSummary } from "@/lib/analysis";
import { claudeConfigured, MODEL } from "@/lib/ai/claude";
import { Kpi } from "@/components/ui";

export const dynamic = "force-dynamic";

const STEPS = [
  ["Student academic data", "Marks · Attendance · Assessments · Topics"],
  ["Academic data analysis", "Performance calculation · Trend analysis"],
  ["AI-based analysis", "Learning gaps · Weak topics · Risk indicators"],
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
  return (
    <>
      <div className="page-head">
        <div>
          <h1>From marks to a personal learning plan</h1>
          <p className="sub">An AI academic mentor that explains why a student is struggling and what to study next, for students and faculty.</p>
        </div>
        <div className="row">
          <Link className="btn btn-primary" href="/faculty">Open faculty dashboard</Link>
          <Link className="btn" href="/students">Browse students</Link>
        </div>
      </div>

      <div className="grid g4">
        <Kpi label="Students analysed" value={c.students} hint={`${ds.assessments.length} exam records, ${ds.topicScores.length} topic scores`} />
        <Kpi label="Class average" value={`${c.overall}%`} hint={`Attendance ${c.attendance}%`} />
        <Kpi label="Need academic attention" value={c.risk.high} hint={`${c.risk.medium} more at medium risk`} />
        <Kpi label="Improving / declining" value={`${c.improving.length} / ${c.declining.length}`} hint="Across four internal exams" />
      </div>

      <h2 className="section" style={{ marginTop: 28 }}>How it works</h2>
      <div className="steps">
        {STEPS.map(([t, d], i) => (
          <div className="step" key={t}><div className="n">STEP {i + 1}</div><strong>{t}</strong><p className="small muted">{d}</p></div>
        ))}
      </div>

      {pair ? (
        <div className="card section" style={{ marginTop: 20 }}>
          <h2>Same score, different needs</h2>
          <p className="sub">A report card shows these two students as nearly identical. The assistant gives them different plans.</p>
          <div className="grid g2">
            {pair.map((s) => (
              <div className="rec" key={s.student.id}>
                <h3><Link href={`/students/${s.student.id}`}>{s.student.name}</Link> · {s.overall}% overall</h3>
                <p className="small">Strongest: <strong>{s.strongest.subject}</strong> ({s.strongest.average}%) · Weakest: <strong>{s.weakest.subject}</strong> ({s.weakest.average}%)</p>
                <p className="small muted">{s.keyObservation}</p>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      <div className="grid g2 section" style={{ marginTop: 20 }}>
        <div className="card">
          <h2>System status</h2>
          <p>Data source: <span className={`badge ${ds.source === "supabase" ? "b-good" : "b-neutral"}`}>{ds.source === "supabase" ? "Supabase" : "Bundled sample dataset"}</span></p>
          <p>AI engine: <span className={`badge ${claudeConfigured() ? "b-good" : "b-neutral"}`}>{claudeConfigured() ? `Claude (${MODEL})` : "Rule-based (AI not configured)"}</span></p>
          <p className="small muted">Both work out of the box. Claude is called through Vercel AI Gateway; if it is unavailable the rule-based engine takes over automatically.</p>
        </div>
        <div className="card">
          <h2>Built with</h2>
          <p className="small">Next.js (React + TypeScript) for frontend and API · Supabase (Postgres) for data · Recharts for charts · Claude API for the AI layer · Vercel for hosting.</p>
          <p className="small"><Link href="/methodology">Read how recommendations are generated →</Link></p>
        </div>
      </div>
    </>
  );
}
