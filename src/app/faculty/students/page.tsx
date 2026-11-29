import Link from "next/link";
import { loadClass } from "@/lib/cohort";
import type { StudentAnalysis } from "@/lib/analysis";

export const dynamic = "force-dynamic";
export const metadata = { title: "Students to watch" };

const GROUPS = ["attention", "support", "improving", "declining"] as const;
type Group = (typeof GROUPS)[number];

export default async function StudentsToWatch({ searchParams }: { searchParams: Promise<{ group?: string }> }) {
  const { c } = await loadClass();
  const g: Group = (GROUPS as readonly string[]).includes((await searchParams).group ?? "") ? ((await searchParams).group as Group) : "attention";
  const lists: Record<Group, { label: string; hint: string; rows: StudentAnalysis[]; metric: (a: StudentAnalysis) => React.ReactNode }> = {
    attention: { label: "Need attention", hint: "High risk from scores, attendance or a falling trend.", rows: c.needsAttention, metric: (a) => <span className="muted">{a.risk.flags.filter((f) => f.severity === "high").length} serious {a.risk.flags.filter((f) => f.severity === "high").length === 1 ? "issue" : "issues"} · {a.overall}%</span> },
    support: { label: "Below 50% overall", hint: "Students who need extra academic support.", rows: c.additionalSupport, metric: (a) => <span>{a.overall}%</span> },
    improving: { label: "Improving", hint: "Rising by at least 2.5 points per exam.", rows: c.improving, metric: (a) => <span className="t-good">{a.overallFirst}% → {a.overallLatest}%</span> },
    declining: { label: "Declining", hint: "Falling by at least 2.5 points per exam.", rows: c.declining, metric: (a) => <span className="t-bad">{a.overallFirst}% → {a.overallLatest}%</span> },
  };
  const cur = lists[g];
  return (
    <>
      <div className="seg" style={{ marginBottom: 24 }}>
        {GROUPS.map((k) => (
          <Link key={k} href={`/faculty/students?group=${k}`} scroll={false} className={k === g ? "on" : ""} aria-current={k === g ? "page" : undefined}>
            {lists[k].label} <span className="muted">{lists[k].rows.length}</span>
          </Link>
        ))}
      </div>
      <div className="card" style={{ maxWidth: 760 }}>
        <p className="muted" style={{ marginBottom: 8 }}>{cur.hint}</p>
        {cur.rows.length === 0 ? <p className="muted" style={{ margin: 0 }}>Nobody in this group.</p> : cur.rows.map((a) => (
          <Link className="link-row" href={`/students/${a.student.id}`} key={a.student.id}>
            <span><span className="name">{a.student.name}</span> <span className="muted small">· weakest in {a.weakest.subject}</span></span>
            <span className="small num">{cur.metric(a)}</span>
          </Link>
        ))}
      </div>
    </>
  );
}
