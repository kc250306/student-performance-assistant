import { THRESHOLDS, WEIGHTS } from "@/lib/analysis";
import { MODEL } from "@/lib/ai/claude";

export default function MethodologyPage() {
  return (
    <div style={{ maxWidth: 860 }}>
      <div className="page-head">
        <div><h1>How the recommendations are generated</h1><p className="sub">Numbers are computed by code. The AI interprets those numbers and nothing else. Faculty review the result.</p></div>
      </div>

      <div className="card">
        <h2>1. Data</h2>
        <p>Each student has, per subject and per internal exam: internal marks (out of 50), assignment marks (out of 20), attendance %, and a score for each topic. We also store topic completion (completed or pending) and practice activity (attempts and average practice score). Records are dated, so the full history is kept.</p>
      </div>

      <div className="card section">
        <h2>2. Deterministic analysis (no AI)</h2>
        <ul className="list">
          <li><strong>Exam score</strong> = {WEIGHTS.internal * 100}% × internal % + {WEIGHTS.assignment * 100}% × assignment %.</li>
          <li><strong>Subject average</strong> = mean of exam scores. <strong>Overall</strong> = mean of subject averages.</li>
          <li><strong>Level</strong>: Strong ≥ 75%, Good ≥ 60%, Needs attention ≥ 45%, otherwise Critical.</li>
          <li><strong>Trend</strong>: least-squares slope across exams. ≥ +{THRESHOLDS.trendSlope} points per exam is improving, ≤ −{THRESHOLDS.trendSlope} is declining.</li>
          <li><strong>Weak topic</strong>: topic average or latest score below {THRESHOLDS.weakTopic}%.</li>
          <li><strong>Risk indicators</strong>: overall below {THRESHOLDS.overallAtRisk}%; subject below {THRESHOLDS.subjectCritical}% (high) or {THRESHOLDS.subjectWeak}% (medium); attendance below {THRESHOLDS.attendanceCritical}% (high) or {THRESHOLDS.attendance}% (medium); declining trend; weak topics with fewer than 3 practice attempts; 2+ pending topics. Each flag stores the exact numbers that triggered it.</li>
          <li><strong>Risk level</strong>: high if any high flag or weighted score ≥ 9 (high = 3, medium = 2, low = 1), medium if ≥ 4, otherwise low.</li>
          <li><strong>Priority order</strong>: subjects ranked by need = (100 − average) + 3 × decline rate + 10 if attendance &lt; 75% + 4 per weak topic.</li>
        </ul>
      </div>

      <div className="card section">
        <h2>3. AI layer (Claude API)</h2>
        <ol className="list">
          <li>The server builds an <strong>evidence packet</strong> for one student from the analysis above: per-subject scores by exam, class averages, topic scores and status, attendance, practice activity, risk flags and the computed priority order. The label used to generate the sample data is never sent.</li>
          <li>The packet goes to Claude ({MODEL}, called through Vercel AI Gateway) with strict grounding rules: use only these facts, cite them, name only topics that exist, never invent marks or URLs, and say what the data cannot tell.</li>
          <li>Claude must answer in a fixed JSON schema (structured outputs): learning gaps, up to three prioritised recommendations, a weekly study plan within the student&apos;s available hours, and a progress verdict. Each gap and recommendation carries an <strong>evidence</strong> list quoting the numbers behind it, shown in the app as &ldquo;Why&rdquo;.</li>
          <li>The output is validated against the schema and saved with the model name and time. If the AI is not configured, the gateway errors, or its credit runs out, a rule-based engine produces the same structure from fixed thresholds, so the two can be compared side by side.</li>
          <li>Students can also ask questions in a grounded chat, generate practice quizzes for weak topics, and get recommendations in other languages.</li>
        </ol>
      </div>

      <div className="card section">
        <h2>4. Human review</h2>
        <p>Every AI result starts as <em>pending review</em>. Faculty approve it, approve it with a correction note, or reject it, from the student page. The faculty dashboard lists the latest recommendation for each student with its review status.</p>
      </div>

      <div className="card section">
        <h2>5. Progress tracking</h2>
        <p>Each student page compares first, previous and latest exams for every subject and topic, shows attendance over time, and states whether the student is improving, stable or declining. When new exam records are imported, regenerating recommendations shows whether earlier advice is paying off (for example, a weak topic rising above {THRESHOLDS.weakTopic}%).</p>
      </div>

      <div className="card section">
        <h2>Why this avoids fabricated recommendations</h2>
        <ul className="list">
          <li>The AI never sees raw tables and never computes numbers; all figures come from tested code.</li>
          <li>Recommendations must cite evidence from the packet, which faculty can check against the charts on the same page.</li>
          <li>Topics and subjects are limited to those in the student&apos;s records.</li>
          <li>A human approves before anything is treated as an academic decision.</li>
        </ul>
      </div>
    </div>
  );
}
