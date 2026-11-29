import Link from "next/link";
import { notFound } from "next/navigation";
import { getDataset } from "@/lib/data";
import { loadAnalysis } from "@/lib/student";
import { RiskBadge, TrendBadge } from "@/components/ui";
import SubNav from "@/components/SubNav";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const a = await loadAnalysis((await params).id);
  return { title: a?.student.name ?? "Student" };
}

export default async function StudentLayout({ children, params }: { children: React.ReactNode; params: Promise<{ id: string }> }) {
  const { id } = await params;
  const a = await loadAnalysis(id);
  if (!a) notFound();
  const ds = await getDataset();
  const idx = ds.students.findIndex((s) => s.id === id);
  const prev = ds.students[idx - 1]?.id, next = ds.students[idx + 1]?.id;
  const base = `/students/${id}`;
  return (
    <>
      <div className="page-head" style={{ marginBottom: 28 }}>
        <div>
          <div className="crumb"><Link href="/students">Students</Link> / {a.student.id}</div>
          <h1>{a.student.name}</h1>
          <div className="row" style={{ gap: 8, alignItems: "center" }}>
            <span className="muted">{a.student.course} · Semester {a.student.semester}</span>
            <RiskBadge level={a.risk.level} />
            <TrendBadge trend={a.overallTrend} />
          </div>
        </div>
        <div className="row" style={{ gap: 6 }}>
          {prev ? <Link className="btn btn-ghost" href={`/students/${prev}`} title="Previous student">← Previous</Link> : null}
          {next ? <Link className="btn btn-ghost" href={`/students/${next}`} title="Next student">Next →</Link> : null}
        </div>
      </div>
      <SubNav items={[
        { href: base, label: "Overview" },
        { href: `${base}/subjects`, label: "Subjects" },
        { href: `${base}/topics`, label: "Topics" },
        { href: `${base}/plan`, label: "Study plan" },
      ]} />
      {children}
    </>
  );
}
