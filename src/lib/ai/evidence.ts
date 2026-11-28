import type { StudentAnalysis } from "../analysis";
import { THRESHOLDS, WEIGHTS } from "../analysis";

/**
 * The only information Claude receives about a student. Built entirely from the
 * deterministic analysis, so every number the AI can cite exists in our data.
 * The synthetic "profile" label used to generate sample data is deliberately excluded.
 */
export function buildEvidence(a: StudentAnalysis) {
  return {
    student: { id: a.student.id, name: a.student.name, course: a.student.course, semester: a.student.semester },
    method: {
      subjectScore: `${WEIGHTS.internal * 100}% internal exam % + ${WEIGHTS.assignment * 100}% assignment %`,
      weakTopicRule: `topic average or latest score below ${THRESHOLDS.weakTopic}%`,
      trendRule: `least-squares slope across exams; >= +${THRESHOLDS.trendSlope} improving, <= -${THRESHOLDS.trendSlope} declining`,
      attendanceRequirement: `${THRESHOLDS.attendance}%`,
    },
    overall: {
      averagePct: a.overall,
      firstExamPct: a.overallFirst,
      latestExamPct: a.overallLatest,
      previousExamPct: a.overallPrevious,
      trend: a.overallTrend,
      slopePerExam: a.overallSlope,
      strongestSubject: `${a.strongest.subject} (${a.strongest.average}%)`,
      weakestSubject: `${a.weakest.subject} (${a.weakest.average}%)`,
      averageAttendancePct: a.attendanceAverage,
      topicsCompleted: `${a.topicsCompleted} of ${a.topicsTotal}`,
    },
    subjects: a.subjects.map((s) => ({
      subject: s.subject,
      averagePct: s.average,
      classAveragePct: s.classAverage,
      level: s.level,
      examScoresPct: s.exams.map((e) => `${e.exam} (${e.date}): ${e.score}% [internal ${e.internalPct}%, assignment ${e.assignmentPct}%]`),
      latestChangeVsPrevious: s.change,
      trend: s.trend,
      slopePerExam: s.slope,
      attendanceLatestPct: s.attendanceLatest,
      attendanceChangeSinceFirstExam: s.attendanceChange,
      topics: s.topics.map((t) => `${t.topic}: avg ${t.average}%, first ${t.first}%, latest ${t.latest}%, ${t.status}`),
      weakTopics: s.weakTopics.map((t) => t.topic),
      practiceAttempts: s.practiceAttempts,
      practiceAveragePct: s.practiceAverage,
    })),
    riskLevel: a.risk.level,
    riskIndicators: a.risk.flags.map((f) => `[${f.severity}] ${f.message}`),
    computedPriorityOrder: a.priorities,
  };
}
export type Evidence = ReturnType<typeof buildEvidence>;
