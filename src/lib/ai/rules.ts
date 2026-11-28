// Rule-based recommendation engine. Used when ANTHROPIC_API_KEY is not set, and as a
// transparent baseline to compare with Claude. Produces the same schema as the AI.
import type { StudentAnalysis, SubjectAnalysis } from "../analysis";
import type { Insights } from "./schema";

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"] as const;
const ACTIVITIES = ["Concept revision with notes", "Worked examples", "Practice questions", "Timed mini-test", "Review mistakes and re-attempt"];

function gapFor(s: SubjectAnalysis): Insights["learningGaps"][number] | null {
  const evidence: string[] = [];
  if (s.level === "Critical" || s.level === "Needs attention") evidence.push(`${s.subject} average ${s.average}% vs class average ${s.classAverage}%`);
  for (const t of s.weakTopics.slice(0, 3)) evidence.push(`${t.topic}: average ${t.average}%, latest ${t.latest}%`);
  if (s.trend === "declining") evidence.push(`Scores fell from ${s.exams[0].score}% to ${s.latest}% (${s.slope} points per exam)`);
  if (s.attendanceLatest < 75) evidence.push(`Attendance ${s.attendanceLatest}%`);
  if (evidence.length === 0) return null;
  const severity = s.level === "Critical" || (s.trend === "declining" && s.average < 60) ? "high" : s.level === "Needs attention" || s.weakTopics.length >= 2 ? "medium" : "low";
  const reasons: string[] = [];
  if (s.weakTopics.length) reasons.push(`low scores in ${s.weakTopics.map((t) => t.topic).join(", ")}`);
  if (s.trend === "declining") reasons.push("a downward trend across recent exams");
  if (s.attendanceLatest < 75) reasons.push("missed classes");
  if (!reasons.length) reasons.push(`an average below the expected level`);
  return { subject: s.subject, topics: s.weakTopics.map((t) => t.topic), severity, reason: `${s.subject} needs attention because of ${reasons.join(", ")}.`, evidence };
}

export function rulesInsights(a: StudentAnalysis, hoursPerWeek: number): Insights {
  const ordered = [...a.subjects].sort((x, y) => y.needScore - x.needScore);
  const learningGaps = ordered.map(gapFor).filter((g): g is NonNullable<typeof g> => g !== null);
  const focus = ordered.filter((s) => learningGaps.some((g) => g.subject === s.subject)).slice(0, 3);

  const recommendations: Insights["recommendations"] = focus.map((s, i) => {
    const topics = s.weakTopics.length ? s.weakTopics.map((t) => t.topic) : [...s.topics].sort((x, y) => x.average - y.average).slice(0, 2).map((t) => t.topic);
    const qCount = s.level === "Critical" ? 20 : 15;
    return {
      priority: i + 1,
      subject: s.subject,
      issue: `${s.subject} at ${s.average}% (${s.level.toLowerCase()})${topics.length ? `, weakest in ${topics.slice(0, 2).join(" and ")}` : ""}.`,
      topicsToRevise: topics,
      actions: [
        `Revise the core concepts of ${topics[0]}.`,
        ...(topics[1] ? [`Go through worked examples on ${topics[1]}.`] : []),
        `Solve ${qCount} practice questions on ${topics.join(", ")}.`,
        `Attempt a short timed assessment on ${topics[0]}.`,
        `Review incorrect answers and re-attempt them after two days.`,
        ...(s.attendanceLatest < 75 ? [`Attend every ${s.subject} class this month (currently ${s.attendanceLatest}%).`] : []),
      ],
      resources: topics.slice(0, 2).flatMap((t) => [`Textbook chapter and class notes on ${t}`, `Video lecture on ${t}`]),
      practice: `${qCount} questions per week on ${topics.slice(0, 2).join(" and ")}, starting easy and moving to exam level.`,
      revisionFrequency: s.level === "Critical" ? "Daily short revision, 4 sessions a week" : "3 sessions a week",
      assessment: `Short quiz on ${topics[0]} at the end of the week; compare with the latest score of ${s.weakTopics[0]?.latest ?? s.latest}%.`,
      expectedOutcome: `Lift ${topics[0]} above 50% and move ${s.subject} closer to the class average of ${s.classAverage}%.`,
      evidence: learningGaps.find((g) => g.subject === s.subject)?.evidence ?? [],
    };
  });
  if (recommendations.length === 0) {
    const s = a.weakest;
    recommendations.push({
      priority: 1, subject: s.subject, issue: `No major gaps. ${s.subject} is the lowest subject at ${s.average}%.`,
      topicsToRevise: [...s.topics].sort((x, y) => x.average - y.average).slice(0, 2).map((t) => t.topic),
      actions: ["Keep weekly revision of all subjects.", `Attempt advanced problems in ${s.subject}.`, "Take one full mock test before the next internal exam."],
      resources: [`Advanced problem sets in ${s.subject}`], practice: "10 challenging questions per week", revisionFrequency: "2 sessions a week",
      assessment: "Full-length mock test", expectedOutcome: "Maintain the current strong performance.", evidence: [`Overall ${a.overall}%`],
    });
  }

  // Study plan: spread available minutes over 6 days in proportion to need, Sunday for weekly review.
  const total = Math.max(60, Math.round(hoursPerWeek * 60));
  const sunday = Math.round((total * 0.15) / 15) * 15 || 15;
  const weekday = total - sunday;
  const weights = ordered.map((s) => Math.max(5, s.needScore));
  const wsum = weights.reduce((x, y) => x + y, 0);
  const sessions: { subject: SubjectAnalysis; minutes: number }[] = [];
  ordered.forEach((s, i) => {
    let mins = Math.max(30, Math.round((weekday * weights[i]) / wsum / 15) * 15);
    while (mins > 0) { const m = mins > 60 ? 60 : mins; sessions.push({ subject: s, minutes: m }); mins -= m; }
  });
  // Place each session (largest first) on the lightest day that does not already have that subject.
  const load = Object.fromEntries(DAYS.map((d) => [d, 0])) as Record<(typeof DAYS)[number], number>;
  const daySubjects = Object.fromEntries(DAYS.map((d) => [d, new Set<string>()])) as Record<(typeof DAYS)[number], Set<string>>;
  const studyPlan: Insights["studyPlan"] = [];
  const topicCursor: Record<string, number> = {};
  for (const sess of [...sessions].sort((x, y) => y.minutes - x.minutes || y.subject.needScore - x.subject.needScore)) {
    const s = sess.subject;
    const candidates = [...DAYS].sort((x, y) => load[x] - load[y]);
    const day = candidates.find((d) => !daySubjects[d].has(s.subject)) ?? candidates[0];
    load[day] += sess.minutes; daySubjects[day].add(s.subject);
    const pool = s.weakTopics.length ? s.weakTopics.map((t) => t.topic) : [...s.topics].sort((x, y) => x.average - y.average).map((t) => t.topic);
    const k = (topicCursor[s.subject] = (topicCursor[s.subject] ?? -1) + 1);
    const activity = s.weakTopics.length ? ACTIVITIES[k % ACTIVITIES.length] : "Light revision and mixed practice";
    studyPlan.push({ day, subject: s.subject, topic: pool[k % pool.length], activity, minutes: sess.minutes });
  }
  studyPlan.sort((x, y) => DAYS.indexOf(x.day as (typeof DAYS)[number]) - DAYS.indexOf(y.day as (typeof DAYS)[number]) || y.minutes - x.minutes);
  studyPlan.push({ day: "Sunday", subject: "All subjects", topic: "Weekly review", activity: "Review the week's mistakes and update the topic checklist", minutes: sunday });

  const improving = a.subjects.filter((s) => s.trend === "improving");
  const declining = a.subjects.filter((s) => s.trend === "declining");
  const status = improving.length && declining.length ? "mixed" : a.overallTrend;
  const practiceNote = improving.length
    ? ` Practice in ${improving.map((s) => `${s.subject} (${s.practiceAttempts} attempts)`).join(", ")} coincides with rising scores.`
    : "";

  return {
    summary: `${a.student.name} has an overall score of ${a.overall}% (latest exam ${a.overallLatest}%). Strongest subject is ${a.strongest.subject} at ${a.strongest.average}%; ${a.keyObservation} Risk level: ${a.risk.level}.`,
    learningGaps,
    recommendations,
    studyPlan,
    progressVerdict: { status, explanation: a.progressSummary + practiceNote },
    dataCaveats: ["Generated by the rule-based engine (no AI key configured). Recommendations follow fixed thresholds."],
  };
}
