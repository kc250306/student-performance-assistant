"use client";
import Link from "next/link";
import { useMemo, useState } from "react";

export type StudentRow = { id: string; name: string; overall: number; latest: number; trend: string; slope: number; risk: string; attendance: number; weakest: string; weakestScore: number; level: string };

const riskCls: Record<string, string> = { high: "b-bad", medium: "b-warn", low: "b-good" };
const trendCls: Record<string, string> = { improving: "b-good", declining: "b-bad", stable: "b-neutral" };

export default function StudentTable({ rows }: { rows: StudentRow[] }) {
  const [q, setQ] = useState("");
  const [risk, setRisk] = useState("all");
  const [trend, setTrend] = useState("all");
  const [sort, setSort] = useState<keyof StudentRow>("id");
  const shown = useMemo(() => rows
    .filter((r) => (r.name + r.id).toLowerCase().includes(q.toLowerCase()) && (risk === "all" || r.risk === risk) && (trend === "all" || r.trend === trend))
    .sort((a, b) => (typeof a[sort] === "number" ? (a[sort] as number) - (b[sort] as number) : String(a[sort]).localeCompare(String(b[sort])))), [rows, q, risk, trend, sort]);
  const th = (k: keyof StudentRow, label: string, num = false) => <th className={num ? "num" : ""} style={{ cursor: "pointer" }} onClick={() => setSort(k)}>{label}{sort === k ? " ▾" : ""}</th>;
  return (
    <div className="card">
      <div className="row" style={{ marginBottom: 12 }}>
        <input placeholder="Search name or ID" value={q} onChange={(e) => setQ(e.target.value)} style={{ flex: 1, minWidth: 180 }} />
        <select value={risk} onChange={(e) => setRisk(e.target.value)}><option value="all">All risk levels</option><option value="high">High risk</option><option value="medium">Medium risk</option><option value="low">Low risk</option></select>
        <select value={trend} onChange={(e) => setTrend(e.target.value)}><option value="all">All trends</option><option value="improving">Improving</option><option value="stable">Stable</option><option value="declining">Declining</option></select>
      </div>
      <div className="table-wrap">
        <table>
          <thead><tr>{th("id", "ID")}{th("name", "Student")}{th("overall", "Overall", true)}{th("latest", "Latest exam", true)}{th("attendance", "Attendance", true)}{th("weakestScore", "Weakest subject")}{th("slope", "Trend")}{th("risk", "Risk")}</tr></thead>
          <tbody>
            {shown.map((r) => (
              <tr key={r.id}>
                <td className="muted">{r.id}</td>
                <td><Link href={`/students/${r.id}`}>{r.name}</Link></td>
                <td className="num">{r.overall}%</td>
                <td className="num">{r.latest}%</td>
                <td className="num" style={{ color: r.attendance < 75 ? "var(--bad)" : undefined }}>{r.attendance}%</td>
                <td>{r.weakest} <span className="muted">({r.weakestScore}%)</span></td>
                <td><span className={`badge ${trendCls[r.trend]}`}>{r.trend}</span></td>
                <td><span className={`badge ${riskCls[r.risk]}`}>{r.risk}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="small muted" style={{ marginTop: 8 }}>{shown.length} of {rows.length} students</p>
    </div>
  );
}
