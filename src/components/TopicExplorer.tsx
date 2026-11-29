"use client";
import { useState } from "react";
import type { TopicStat } from "@/lib/analysis";
import { TopicBarChart } from "./charts";
import { Delta } from "./ui";

export default function TopicExplorer({ subjects, initial }: { subjects: { subject: string; weak: number; topics: TopicStat[] }[]; initial: string }) {
  const [current, setCurrent] = useState(initial);
  const s = subjects.find((x) => x.subject === current) ?? subjects[0];
  return (
    <>
      <div className="block-head" style={{ marginBottom: 20 }}>
        <div className="seg" role="tablist">
          {subjects.map((x) => (
            <button key={x.subject} role="tab" aria-selected={x.subject === s.subject} className={x.subject === s.subject ? "on" : ""} onClick={() => setCurrent(x.subject)}>
              {x.subject}{x.weak ? <span className="t-bad"> · {x.weak}</span> : null}
            </button>
          ))}
        </div>
        <span className="small muted">A topic is weak when its average or latest score is below 50%</span>
      </div>
      <div className="grid g2">
        <div className="card">
          <h2>Average score by topic</h2>
          <TopicBarChart data={s.topics.map((t) => ({ topic: t.topic, average: t.average, weak: t.average < 50 || t.latest < 50 }))} />
        </div>
        <div className="card">
          <h2>First exam to latest</h2>
          <div className="table-wrap plain-table">
            <table>
              <thead><tr><th>Topic</th><th className="num">First</th><th className="num">Latest</th><th className="num">Change</th><th>Status</th></tr></thead>
              <tbody>
                {s.topics.map((t) => (
                  <tr key={t.topic}>
                    <td>{t.topic}</td><td className="num muted">{t.first}%</td><td className={`num ${t.latest < 50 ? "t-bad" : ""}`}>{t.latest}%</td><td className="num"><Delta value={t.change} /></td>
                    <td><span className={`badge ${t.status === "completed" ? "b-good" : "b-warn"}`}>{t.status === "completed" ? "Done" : "Pending"}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </>
  );
}
