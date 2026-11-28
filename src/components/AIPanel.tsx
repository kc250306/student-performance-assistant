"use client";
import { useState } from "react";
import type { InsightRecord, ReviewRecord } from "@/lib/ai/schema";
import { TrendBadge } from "./ui";

const LANGUAGES = ["English", "Hindi", "Marathi", "Tamil", "Telugu", "Bengali", "Spanish"];
const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

export default function AIPanel({ studentId, initial, initialReviews, aiEnabled }: { studentId: string; initial: InsightRecord | null; initialReviews: ReviewRecord[]; aiEnabled: boolean }) {
  const [insight, setInsight] = useState<InsightRecord | null>(initial);
  const [reviews, setReviews] = useState<ReviewRecord[]>(initialReviews);
  const [hours, setHours] = useState(initial?.hours_per_week ?? 8);
  const [language, setLanguage] = useState(initial?.language ?? "English");
  const [engine, setEngine] = useState<"auto" | "rules">(aiEnabled ? "auto" : "rules");
  const [loading, setLoading] = useState(false);
  const [warning, setWarning] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<"gaps" | "recs" | "plan" | "progress">("recs");

  async function generate() {
    setLoading(true); setError(null); setWarning(null);
    try {
      const res = await fetch("/api/insights", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ studentId, hoursPerWeek: hours, language, engine }) });
      const j = await res.json();
      if (!res.ok) throw new Error(j.error || "Request failed");
      setInsight(j.insight); setWarning(j.warning ?? null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }

  const p = insight?.payload;
  const review = insight ? reviews.find((r) => String(r.insight_id) === String(insight.id)) : undefined;
  const planTotal = p?.studyPlan.reduce((a, s) => a + s.minutes, 0) ?? 0;

  return (
    <div className="card">
      <div className="card-head">
        <h2>{aiEnabled ? "AI learning gaps, recommendations and study plan" : "Learning gaps, recommendations and study plan"}</h2>
        {insight ? (
          <span className={`badge ${insight.source === "claude" ? "b-info" : "b-neutral"} plain`}>
            {insight.source === "claude" ? `Claude (${insight.model})` : "Rule-based engine"} · {new Date(insight.created_at).toLocaleString()}
          </span>
        ) : null}
      </div>

      <div className="row" style={{ marginBottom: 12 }}>
        <label className="field">Study time per week (hours)
          <input type="number" min={1} max={40} value={hours} onChange={(e) => setHours(Number(e.target.value))} style={{ width: 120 }} />
        </label>
        {aiEnabled ? <><label className="field">Language
          <select value={language} onChange={(e) => setLanguage(e.target.value)} disabled={engine === "rules"}>
            {LANGUAGES.map((l) => <option key={l}>{l}</option>)}
          </select>
        </label>
        <label className="field">Engine
          <select value={engine} onChange={(e) => setEngine(e.target.value as "auto" | "rules")}>
            <option value="auto">Claude AI{aiEnabled ? "" : " (not configured)"}</option>
            <option value="rules">Rule-based baseline</option>
          </select>
        </label></> : null}
        <button className="btn btn-primary" onClick={generate} disabled={loading}>
          {loading ? <><span className="spinner" /> Analysing…</> : insight ? "Regenerate" : "Generate recommendations"}
        </button>
      </div>
      {loading && engine === "auto" ? <p className="small muted">Claude is reading the computed evidence. This usually takes 20 to 60 seconds.</p> : null}
      {warning ? <div className="callout-warn" style={{ marginBottom: 12 }}>{warning}</div> : null}
      {error ? <div className="callout-warn" style={{ marginBottom: 12 }}>Error: {error}</div> : null}

      {!p ? (
        <div className="note">No recommendations yet. Choose the student&apos;s weekly study time and click Generate. Recommendations are built only from the numbers computed from this student&apos;s records, shown on this page.</div>
      ) : (
        <>
          <div className="callout" style={{ marginBottom: 12 }}>{p.summary}</div>
          <div className="tabs">
            {([["recs", `Recommendations (${p.recommendations.length})`], ["gaps", `Learning gaps (${p.learningGaps.length})`], ["plan", "Weekly study plan"], ["progress", "Progress verdict"]] as const).map(([k, label]) => (
              <button key={k} className={`tab ${tab === k ? "active" : ""}`} onClick={() => setTab(k)}>{label}</button>
            ))}
          </div>

          {tab === "recs" && p.recommendations.sort((a, b) => a.priority - b.priority).map((r) => (
            <div className="rec" key={r.priority + r.subject}>
              <div className="card-head" style={{ marginBottom: 6 }}>
                <h3 style={{ margin: 0 }}>Priority {r.priority}: {r.subject}</h3>
                <span className="small muted">{r.revisionFrequency}</span>
              </div>
              <p><strong>Identified issue:</strong> {r.issue}</p>
              {r.topicsToRevise.length ? <p><strong>Topics to revise:</strong> {r.topicsToRevise.join(", ")}</p> : null}
              <strong>Recommended actions</strong>
              <ol className="list">{r.actions.map((a, i) => <li key={i}>{a}</li>)}</ol>
              <div className="grid g2" style={{ gap: 8, marginTop: 8 }}>
                <div><strong className="small">Resources</strong><ul className="list small">{r.resources.map((x, i) => <li key={i}>{x}</li>)}</ul></div>
                <div className="small">
                  <p><strong>Practice:</strong> {r.practice}</p>
                  <p><strong>Suggested assessment:</strong> {r.assessment}</p>
                  <p><strong>Expected outcome:</strong> {r.expectedOutcome}</p>
                </div>
              </div>
              {r.evidence.length ? <div className="evidence"><strong>Why:</strong> {r.evidence.join(" · ")}</div> : null}
            </div>
          ))}

          {tab === "gaps" && (p.learningGaps.length === 0 ? <div className="note">No learning gaps were identified from the data.</div> : p.learningGaps.map((g, i) => (
            <div className="rec" key={i}>
              <div className="card-head" style={{ marginBottom: 6 }}>
                <h3 style={{ margin: 0 }}>{g.subject}</h3>
                <span className={`badge ${g.severity === "high" ? "b-bad" : g.severity === "medium" ? "b-warn" : "b-neutral"}`}>{g.severity}</span>
              </div>
              {g.topics.length ? <p><strong>Weak topics:</strong> {g.topics.join(", ")}</p> : null}
              <p>{g.reason}</p>
              <ul className="list evidence">{g.evidence.map((e, j) => <li key={j}>{e}</li>)}</ul>
            </div>
          )))}

          {tab === "plan" && (
            <>
              <p className="small muted">Total {Math.round(planTotal / 6) / 10} hours of {insight!.hours_per_week} available per week.</p>
              <div className="table-wrap">
                <table>
                  <thead><tr><th>Day</th><th>Subject</th><th>Topic</th><th>Activity</th><th className="num">Duration</th></tr></thead>
                  <tbody>
                    {[...p.studyPlan].sort((a, b) => DAYS.indexOf(a.day) - DAYS.indexOf(b.day)).map((s, i) => (
                      <tr key={i}><td>{s.day}</td><td>{s.subject}</td><td>{s.topic}</td><td>{s.activity}</td><td className="num">{s.minutes >= 60 ? `${Math.floor(s.minutes / 60)} h${s.minutes % 60 ? ` ${s.minutes % 60} min` : ""}` : `${s.minutes} min`}</td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {tab === "progress" && (
            <div>
              <p><TrendBadge trend={p.progressVerdict.status} /></p>
              <p>{p.progressVerdict.explanation}</p>
              {p.dataCaveats.length ? <div className="note"><strong>Data caveats:</strong> {p.dataCaveats.join(" ")}</div> : null}
            </div>
          )}

          <ReviewBox studentId={studentId} insightId={insight!.id} existing={review} onSaved={(r) => setReviews([r, ...reviews])} />
        </>
      )}
    </div>
  );
}

function ReviewBox({ studentId, insightId, existing, onSaved }: { studentId: string; insightId: number | string; existing?: ReviewRecord; onSaved: (r: ReviewRecord) => void }) {
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  async function save(status: ReviewRecord["status"]) {
    setSaving(true);
    const res = await fetch("/api/reviews", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ studentId, insightId, status, note }) });
    const j = await res.json();
    setSaving(false);
    if (res.ok) { onSaved(j.review); setNote(""); }
  }
  return (
    <div className="section note" style={{ marginTop: 16 }}>
      <strong style={{ color: "var(--text)" }}>Faculty review</strong>
      <p className="small">Recommendations are suggestions until a faculty member reviews them.</p>
      {existing ? (
        <p>
          Status: <span className={`badge ${existing.status === "approved" ? "b-good" : existing.status === "rejected" ? "b-bad" : "b-warn"}`}>{existing.status}</span>
          {existing.faculty_note ? <> · &ldquo;{existing.faculty_note}&rdquo;</> : null}
          <span className="small"> · {new Date(existing.created_at).toLocaleString()}</span>
        </p>
      ) : <p><span className="badge b-neutral">Pending review</span></p>}
      <textarea rows={2} placeholder="Optional note or correction for the student" value={note} onChange={(e) => setNote(e.target.value)} />
      <div className="row" style={{ marginTop: 8 }}>
        <button className="btn btn-good" disabled={saving} onClick={() => save("approved")}>Approve</button>
        <button className="btn" disabled={saving || !note.trim()} onClick={() => save("edited")} title="Add a note with your correction first">Approve with edits</button>
        <button className="btn btn-bad" disabled={saving} onClick={() => save("rejected")}>Reject</button>
      </div>
    </div>
  );
}
