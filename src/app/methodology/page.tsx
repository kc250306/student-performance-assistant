import { THRESHOLDS, WEIGHTS } from "@/lib/analysis";
import { MODEL } from "@/lib/ai/claude";

export default function MethodologyPage() {
  return (
    <div style={{ maxWidth: 860 }}>
      <div className="page-head">
        <div><h1>How the recommendations are generated</h1><p className="sub">Every number is computed by tested code from the student&apos;s records. Every recommendation cites those numbers. Faculty review the result.</p></div>
      </div>

      <div className="card">
        <h2>1. Data</h2>
        <p>Each student has, per subject and per internal exam: internal marks (out of 50), assignment marks (out of 20), attendance %, and a score for each topic. We also store topic completion (completed or pending) and practice activity (attempts and average practice score). Records are dated, so the full history is kept.</p>
      </div>

      <div className="card section">
        <h2>2. Analysis</h2>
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
        <h2>3. Recommendation engine</h2>
        <ol className="list">
          <li><strong>Learning gaps.</strong> Any subject at Critical or Needs attention level, or with weak topics, a declining trend or attendance below 75%, becomes a gap. Severity is high for Critical subjects or a decline below 60%, medium for Needs attention or two or more weak topics, otherwise low. Every gap lists the exact numbers behind it, shown in the app as &ldquo;Why&rdquo;.</li>
          <li><strong>Recommendations.</strong> The top three subjects by need get a recommendation: topics to revise (the weak topics, or the two lowest topics), concrete actions, resources by type (textbook chapter, video lecture), a practice target (20 questions a week for Critical subjects, 15 otherwise), revision frequency, an assessment and an expected outcome tied to the latest score and class average.</li>
          <li><strong>Weekly study plan.</strong> The student&apos;s available minutes are split across Monday to Saturday in proportion to each subject&apos;s need, in sessions of 30 to 60 minutes, with each session placed on the lightest day that doesn&apos;t already have that subject. Sunday is a weekly review (about 15% of the time).</li>
          <li><strong>Progress verdict.</strong> Improving, stable, declining or mixed, from the per-subject trends, noting where practice coincides with rising scores.</li>
          <li><strong>Optional AI layer.</strong> The code can also send a grounded evidence packet to Claude ({MODEL}) and ask for the same structure. It is switched off on this deployment; set <code>AI_ENABLED=1</code> to turn it on.</li>
        </ol>
      </div>

      <div className="card section">
        <h2>4. Human review</h2>
        <p>Every generated recommendation starts as <em>pending review</em>. Faculty approve it, approve it with a correction note, or reject it, from the student page. The faculty dashboard lists the latest recommendation for each student with its review status.</p>
      </div>

      <div className="card section">
        <h2>5. Progress tracking</h2>
        <p>Each student page compares first, previous and latest exams for every subject and topic, shows attendance over time, and states whether the student is improving, stable or declining. When new exam records are imported, regenerating recommendations shows whether earlier advice is paying off (for example, a weak topic rising above {THRESHOLDS.weakTopic}%).</p>
      </div>

      <div className="card section">
        <h2>Why the recommendations can be trusted</h2>
        <ul className="list">
          <li>All figures come from deterministic, tested code; nothing is estimated or guessed.</li>
          <li>Recommendations cite the evidence behind them, which faculty can check against the charts on the same page.</li>
          <li>Topics and subjects are limited to those in the student&apos;s records.</li>
          <li>A human approves before anything is treated as an academic decision.</li>
        </ul>
      </div>
    </div>
  );
}
