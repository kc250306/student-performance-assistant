"use client";
import { useState } from "react";
import type { Quiz } from "@/lib/ai/schema";

export default function QuizPanel({ studentId, subjects, defaultSubject }: { studentId: string; subjects: string[]; defaultSubject: string }) {
  const [subject, setSubject] = useState(defaultSubject);
  const [quiz, setQuiz] = useState<{ subject: string; topics: string[]; quiz: Quiz } | null>(null);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function generate() {
    setBusy(true); setError(null); setAnswers({});
    const res = await fetch("/api/quiz", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ studentId, subject, count: 5 }) });
    const j = await res.json();
    setBusy(false);
    if (!res.ok) { setError(j.error); setQuiz(null); return; }
    setQuiz(j);
  }
  const answered = Object.keys(answers).length;
  const correct = quiz ? quiz.quiz.questions.filter((q, i) => answers[i] === q.answerIndex).length : 0;

  return (
    <div className="card">
      <div className="card-head"><h2>Practice quiz on weak topics</h2><span className="badge b-info">AI generated</span></div>
      <div className="row">
        <label className="field">Subject
          <select value={subject} onChange={(e) => setSubject(e.target.value)}>{subjects.map((s) => <option key={s}>{s}</option>)}</select>
        </label>
        <button className="btn btn-primary" onClick={generate} disabled={busy}>{busy ? <><span className="spinner" /> Writing questions…</> : "Generate 5 questions"}</button>
      </div>
      {error ? <div className="callout-warn" style={{ marginTop: 12 }}>{error}</div> : null}
      {quiz ? (
        <div style={{ marginTop: 12 }}>
          <p className="small muted">Topics: {quiz.topics.join(", ")}{answered === quiz.quiz.questions.length ? ` · Score ${correct}/${answered}` : ""}</p>
          {quiz.quiz.questions.map((q, i) => (
            <div className="rec" key={i}>
              <p><strong>Q{i + 1}.</strong> {q.question} <span className="badge b-neutral">{q.topic} · {q.difficulty}</span></p>
              <div className="grid" style={{ gap: 6 }}>
                {q.options.map((o, j) => {
                  const chosen = answers[i] === j, show = answers[i] !== undefined;
                  const bg = show && j === q.answerIndex ? "var(--good-soft)" : chosen ? "var(--bad-soft)" : undefined;
                  return <button key={j} className="btn" style={{ justifyContent: "flex-start", background: bg, textAlign: "left" }} disabled={show} onClick={() => setAnswers({ ...answers, [i]: j })}>{String.fromCharCode(65 + j)}. {o}</button>;
                })}
              </div>
              {answers[i] !== undefined ? <p className="small muted" style={{ marginTop: 6 }}>{q.explanation}</p> : null}
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}
