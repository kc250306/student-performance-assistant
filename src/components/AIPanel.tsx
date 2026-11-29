"use client";
import { useState } from "react";
import type { InsightRecord, ReviewRecord } from "@/lib/ai/schema";
import { TrendBadge } from "./ui";

const LANGUAGES = ["English", "Hindi", "Marathi", "Tamil", "Telugu", "Bengali", "Spanish"];
const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const fmtMin = (m: number) => (m >= 60 ? `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ""}` : `${m} min`);

export default function AIPanel({ studentId, initial, initialReviews, aiEnabled }: { studentId: string; initial: InsightRecord | null; initialReviews: ReviewRecord[]; aiEnabled: boolean }) {
  const [insight, setInsight] = useState<InsightRecord | null>(initial);
  const [reviews, setReviews] = useState<ReviewRecord[]>(initialReviews);
  const [hours, setHours] = useState(initial?.hours_per_week ?? 8);
  const [language, setLanguage] = useState(initial?.language ?? "English");
  const [engine, setEngine] = useState<"auto" | "rules">(aiEnabled ? "auto" : "rules");
  const [loading, setLoading] = useState(false);
  const [warning, setWarning] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<"recs" | "gaps" | "plan" | "progress">("recs");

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

  const controls = (
    <div className="row">
      <label className="field">Study time per week
        <span className="row" style={{ gap: 8, alignItems: "center", flexWrap: "nowrap" }}>
          <input type="number" min={1} max={40} value={hours} onChange={(e) => setHours(Number(e.target.value))} style={{ width: 80 }} aria-label="Hours per week" />
          <span className="small muted">hours</span>
        </span>
      </label>
      {aiEnabled ? (
        <>
          <label className="field">Language
            <select value={language} onChange={(e) => setLanguage(e.target.value)} disabled={engine === "rules"}>{LANGUAGES.map((l) => <option key={l}>{l}</option>)}</select>
          </label>
          <label className="field">Engine
            <select value={engine} onChange={(e) => setEngine(e.target.value as "auto" | "rules")}>
              <option value="auto">Claude</option>
              <option value="rules">Rule-based</option>
            </select>
          </label>
        </>
      ) : null}
      <button className="btn btn-primary" onClick={generate} disabled={loading}>
        {loading ? <><span className="spinner" /> Working…</> : insight ? "Regenerate" : "Make study plan"}
      </button>
    </div>
  );

  if (!p) {
    return (
      <div className="card" style={{ padding: "36px 32px" }}>
        <h2 style={{ fontFamily: "var(--serif)", fontSize: 24, fontWeight: 500, marginBottom: 8 }}>Make a study plan</h2>
        <p className="muted" style={{ maxWidth: 560, marginBottom: 22 }}>
          Builds learning gaps, up to three priorities and a week-by-week timetable from this student&apos;s own scores. Every suggestion shows the numbers behind it.
        </p>
        {controls}
        {error ? <div className="callout-warn" style={{ marginTop: 16 }}>Something went wrong: {error}</div> : null}
      </div>
    );
  }

  return (
    <>
      <div className="block-head" style={{ alignItems: "flex-end", marginBottom: 20 }}>
        <div>
          <p className="small muted" style={{ margin: 0 }}>
            {insight!.source === "claude" ? `Written by Claude (${insight!.model})` : "Rule-based plan"} · {new Date(insight!.created_at).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })} · {insight!.hours_per_week} h a week
          </p>
        </div>
        {controls}
      </div>
      {warning ? <div className="callout-warn" style={{ marginBottom: 16 }}>{warning}</div> : null}
      {error ? <div className="callout-warn" style={{ marginBottom: 16 }}>Something went wrong: {error}</div> : null}

      <p className="lede" style={{ margin: "0 0 28px" }}>{p.summary}</p>

      <div className="tabs" role="tablist">
        {([["recs", `Priorities (${p.recommendations.length})`], ["plan", "Weekly timetable"], ["gaps", `Learning gaps (${p.learningGaps.length})`], ["progress", "Progress"]] as const).map(([k, label]) => (
          <button key={k} role="tab" aria-selected={tab === k} className={`tab ${tab === k ? "active" : ""}`} onClick={() => setTab(k)}>{label}</button>
        ))}
      </div>

      <div className="card">
        {tab === "recs" && [...p.recommendations].sort((a, b) => a.priority - b.priority).map((r) => (
          <div className="rec" key={r.priority + r.subject}>
            <div className="card-head" style={{ marginBottom: 8 }}>
              <h3 style={{ margin: 0, fontSize: 17 }}><span className="muted" style={{ fontWeight: 400 }}>{r.priority}.</span> {r.subject}</h3>
              <span className="small muted">{r.revisionFrequency}</span>
            </div>
            <p>{r.issue}</p>
            <ol className="list" style={{ marginTop: 12 }}>{r.actions.map((a, i) => <li key={i}>{a}</li>)}</ol>
            <details className="more-info">
              <summary>Resources, practice and how to check progress</summary>
              <div className="grid g2" style={{ gap: 16, marginTop: 12 }}>
                <div className="small"><strong>Resources</strong><ul className="list" style={{ marginTop: 4 }}>{r.resources.map((x, i) => <li key={i}>{x}</li>)}</ul></div>
                <div className="small">
                  <p><strong>Practice.</strong> {r.practice}</p>
                  <p><strong>Check.</strong> {r.assessment}</p>
                  <p style={{ margin: 0 }}><strong>Goal.</strong> {r.expectedOutcome}</p>
                </div>
              </div>
            </details>
            {r.evidence.length ? <div className="evidence"><strong style={{ fontWeight: 500 }}>Based on:</strong> {r.evidence.join(" · ")}</div> : null}
          </div>
        ))}

        {tab === "gaps" && (p.learningGaps.length === 0 ? <p className="muted" style={{ margin: 0 }}>No learning gaps were found in this student&apos;s data.</p> : p.learningGaps.map((g, i) => (
          <div className="rec" key={i}>
            <div className="card-head" style={{ marginBottom: 8 }}>
              <h3 style={{ margin: 0, fontSize: 17 }}>{g.subject}</h3>
              <span className={`badge ${g.severity === "high" ? "b-bad" : g.severity === "medium" ? "b-warn" : "b-neutral"}`}>{g.severity[0].toUpperCase() + g.severity.slice(1)}</span>
            </div>
            <p>{g.reason}</p>
            <ul className="list evidence">{g.evidence.map((e, j) => <li key={j}>{e}</li>)}</ul>
          </div>
        )))}

        {tab === "plan" && (
          <>
            <p className="small muted">{Math.round(planTotal / 6) / 10} of {insight!.hours_per_week} hours used.</p>
            <div className="table-wrap">
              <table>
                <thead><tr><th>Day</th><th>Subject</th><th>Topic</th><th>Activity</th><th className="num">Time</th></tr></thead>
                <tbody>
                  {[...p.studyPlan].sort((a, b) => DAYS.indexOf(a.day) - DAYS.indexOf(b.day)).map((s, i, arr) => (
                    <tr key={i}>
                      <td className="muted" style={{ whiteSpace: "nowrap" }}>{i === 0 || arr[i - 1].day !== s.day ? s.day : ""}</td>
                      <td>{s.subject}</td><td>{s.topic}</td><td className="muted">{s.activity}</td><td className="num" style={{ whiteSpace: "nowrap" }}>{fmtMin(s.minutes)}</td>
                    </tr>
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
            {p.dataCaveats.length ? <p className="small muted" style={{ margin: "14px 0 0" }}>{p.dataCaveats.join(" ")}</p> : null}
          </div>
        )}
      </div>

      <ReviewBox studentId={studentId} insightId={insight!.id} existing={review} onSaved={(r) => setReviews([r, ...reviews])} />
    </>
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
  const label = existing ? { approved: "Approved", edited: "Approved with edits", rejected: "Rejected" }[existing.status] : "Waiting for review";
  return (
    <div className="card section">
      <div className="card-head">
        <h2>Faculty review</h2>
        <span className={`badge ${existing ? (existing.status === "rejected" ? "b-bad" : "b-good") : "b-neutral"}`}>{label}</span>
      </div>
      <p className="small muted">The plan is a suggestion until a faculty member signs it off.</p>
      {existing?.faculty_note ? <p className="small">&ldquo;{existing.faculty_note}&rdquo; <span className="muted">· {new Date(existing.created_at).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}</span></p> : null}
      <textarea rows={2} placeholder="Note or correction for the student (optional)" value={note} onChange={(e) => setNote(e.target.value)} />
      <div className="row" style={{ marginTop: 10 }}>
        <button className="btn btn-good" disabled={saving} onClick={() => save("approved")}>Approve</button>
        <button className="btn" disabled={saving || !note.trim()} onClick={() => save("edited")} title="Write your correction in the note first">Approve with edits</button>
        <button className="btn btn-bad" disabled={saving} onClick={() => save("rejected")}>Reject</button>
      </div>
    </div>
  );
}
