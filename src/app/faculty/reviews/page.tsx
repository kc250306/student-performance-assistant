import Link from "next/link";
import { loadClass } from "@/lib/cohort";
import { listInsights, listReviews } from "@/lib/store";

export const dynamic = "force-dynamic";
export const metadata = { title: "Plans to review" };

export default async function Reviews() {
  const { all } = await loadClass();
  const [insights, reviews] = await Promise.all([listInsights(50), listReviews()]);
  const names = Object.fromEntries(all.map((a) => [a.student.id, a.student.name]));
  const reviewFor = (id: number | string) => reviews.find((r) => String(r.insight_id) === String(id));
  const latest = insights.filter((i, k) => insights.findIndex((j) => j.student_id === i.student_id) === k);
  const pending = latest.filter((i) => !reviewFor(i.id)).length;

  return (
    <div className="card">
      <div className="card-head">
        <h2>Latest plan for each student</h2>
        <span className="small muted">{latest.length ? `${pending} of ${latest.length} waiting` : ""}</span>
      </div>
      {latest.length === 0 ? (
        <p className="muted" style={{ margin: 0 }}>No plans yet. Open a student, go to Study plan and click Make study plan. It will appear here for sign-off.</p>
      ) : (
        <div className="table-wrap">
          <table>
            <thead><tr><th>Student</th><th>Top priority</th><th>Made</th><th>Status</th></tr></thead>
            <tbody>
              {latest.map((i) => {
                const r = reviewFor(i.id);
                const top = [...i.payload.recommendations].sort((x, y) => x.priority - y.priority)[0];
                return (
                  <tr key={String(i.id)}>
                    <td style={{ whiteSpace: "nowrap" }}><Link href={`/students/${i.student_id}/plan`}>{names[i.student_id] ?? i.student_id}</Link></td>
                    <td className="muted">{top ? `${top.subject}: ${top.issue}` : "None"}</td>
                    <td className="small muted" style={{ whiteSpace: "nowrap" }}>{new Date(i.created_at).toLocaleDateString(undefined, { dateStyle: "medium" })}{i.source === "claude" ? " · Claude" : ""}</td>
                    <td>{r ? <span className={`badge ${r.status === "rejected" ? "b-bad" : "b-good"}`}>{r.status === "approved" ? "Approved" : r.status === "edited" ? "Edited" : "Rejected"}</span> : <span className="badge b-neutral">Waiting</span>}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
