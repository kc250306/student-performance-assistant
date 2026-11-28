// Deterministic academic analysis. No AI here: every number shown in the app
// and every fact sent to Claude is computed by the functions in this file.
import type { Dataset, Student } from "./types";

export const WEIGHTS = { internal: 0.7, assignment: 0.3 };
export const THRESHOLDS = {
  weakTopic: 50, // topic average below this is a weak topic
  attendance: 75, // minimum expected attendance
  attendanceCritical: 65,
  trendSlope: 2.5, // points per exam that counts as improving / declining
  subjectCritical: 40,
  subjectWeak: 50,
  overallAtRisk: 50,
};

export type Level = "Strong" | "Good" | "Needs attention" | "Critical";
export type Trend = "improving" | "stable" | "declining";
export type Severity = "high" | "medium" | "low";

export type ExamPoint = { exam: string; date: string; internalPct: number; assignmentPct: number; score: number; attendance: number };
export type TopicStat = { topic: string; average: number; first: number; latest: number; change: number; status: "completed" | "pending" | "unknown" };
export type SubjectAnalysis = {
  subject: string;
  exams: ExamPoint[];
  average: number;
  latest: number;
  previous: number | null;
  change: number | null; // latest - previous
  slope: number; // least-squares points per exam
  trend: Trend;
  attendanceLatest: number;
  attendanceChange: number; // latest - first
  topics: TopicStat[];
  weakTopics: TopicStat[];
  practiceAttempts: number;
  practiceAverage: number | null;
  classAverage: number;
  level: Level;
  needScore: number;
};
export type RiskFlag = { code: string; severity: Severity; subject?: string; message: string };
export type StudentAnalysis = {
  student: Student;
  subjects: SubjectAnalysis[];
  overall: number;
  overallLatest: number;
  overallFirst: number;
  overallPrevious: number | null;
  overallSlope: number;
  overallTrend: Trend;
  strongest: SubjectAnalysis;
  weakest: SubjectAnalysis;
  attendanceAverage: number;
  topicsCompleted: number;
  topicsTotal: number;
  risk: { level: Severity; score: number; flags: RiskFlag[] };
  priorities: string[];
  keyObservation: string;
  progressSummary: string;
};

export const r1 = (x: number) => Math.round(x * 10) / 10;
const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);

export function slopeOf(ys: number[]): number {
  const n = ys.length;
  if (n < 2) return 0;
  const xm = (n - 1) / 2;
  const ym = mean(ys);
  let num = 0, den = 0;
  ys.forEach((y, i) => { num += (i - xm) * (y - ym); den += (i - xm) ** 2; });
  return den === 0 ? 0 : num / den;
}

export const trendOf = (slope: number): Trend =>
  slope >= THRESHOLDS.trendSlope ? "improving" : slope <= -THRESHOLDS.trendSlope ? "declining" : "stable";

export const levelOf = (score: number): Level =>
  score >= 75 ? "Strong" : score >= 60 ? "Good" : score >= 45 ? "Needs attention" : "Critical";

/** Index rows by student once, so analysing 50+ students stays fast. */
export function indexDataset(ds: Dataset) {
  const by = <T extends { student_id: string }>(rows: T[]) => {
    const m = new Map<string, T[]>();
    for (const r of rows) (m.get(r.student_id) ?? m.set(r.student_id, []).get(r.student_id)!).push(r);
    return m;
  };
  return { assessments: by(ds.assessments), topicScores: by(ds.topicScores), topicProgress: by(ds.topicProgress), studyActivity: by(ds.studyActivity) };
}

/** Class average per subject = mean of each student's subject average. */
export function classSubjectAverages(ds: Dataset, idx = indexDataset(ds)): Record<string, number> {
  const acc: Record<string, number[]> = {};
  for (const s of ds.students) {
    const per: Record<string, number[]> = {};
    for (const a of idx.assessments.get(s.id) ?? []) (per[a.subject] ??= []).push(examScore(a));
    for (const [subj, xs] of Object.entries(per)) (acc[subj] ??= []).push(mean(xs));
  }
  return Object.fromEntries(Object.entries(acc).map(([k, v]) => [k, r1(mean(v))]));
}

function examScore(a: { internal_marks: number; internal_max: number; assignment_marks: number; assignment_max: number }) {
  return WEIGHTS.internal * (100 * a.internal_marks / a.internal_max) + WEIGHTS.assignment * (100 * a.assignment_marks / a.assignment_max);
}

export function analyzeStudent(ds: Dataset, studentId: string, idx = indexDataset(ds), classAvg = classSubjectAverages(ds, idx)): StudentAnalysis | null {
  const student = ds.students.find((s) => s.id === studentId);
  if (!student) return null;
  const assessments = idx.assessments.get(studentId) ?? [];
  if (assessments.length === 0) return null;
  const topicScores = idx.topicScores.get(studentId) ?? [];
  const progress = idx.topicProgress.get(studentId) ?? [];
  const activity = idx.studyActivity.get(studentId) ?? [];

  const subjectNames = [...new Set(assessments.map((a) => a.subject))];
  const subjects: SubjectAnalysis[] = subjectNames.map((subject) => {
    const rows = assessments.filter((a) => a.subject === subject).sort((a, b) => a.assessment_date.localeCompare(b.assessment_date));
    const exams: ExamPoint[] = rows.map((a) => ({
      exam: a.exam,
      date: a.assessment_date,
      internalPct: r1(100 * a.internal_marks / a.internal_max),
      assignmentPct: r1(100 * a.assignment_marks / a.assignment_max),
      score: r1(examScore(a)),
      attendance: a.attendance_pct,
    }));
    const scores = exams.map((e) => e.score);
    const slope = slopeOf(scores);
    const latest = scores.at(-1)!;
    const previous = scores.length > 1 ? scores.at(-2)! : null;

    const topicNames = [...new Set(topicScores.filter((t) => t.subject === subject).map((t) => t.topic))];
    const topics: TopicStat[] = topicNames.map((topic) => {
      const ts = topicScores.filter((t) => t.subject === subject && t.topic === topic).sort((a, b) => a.assessment_date.localeCompare(b.assessment_date));
      const vals = ts.map((t) => t.score);
      const status = progress.find((p) => p.subject === subject && p.topic === topic)?.status ?? "unknown";
      return { topic, average: r1(mean(vals)), first: vals[0], latest: vals.at(-1)!, change: r1(vals.at(-1)! - vals[0]), status };
    });
    const weakTopics = topics.filter((t) => t.average < THRESHOLDS.weakTopic || t.latest < THRESHOLDS.weakTopic).sort((a, b) => a.average - b.average);
    const act = activity.find((a) => a.subject === subject);
    const average = r1(mean(scores));
    const attendanceLatest = exams.at(-1)!.attendance;
    const needScore = r1((100 - average) + Math.max(0, -slope * 3) + (attendanceLatest < THRESHOLDS.attendance ? 10 : 0) + weakTopics.length * 4);
    return {
      subject, exams, average, latest, previous,
      change: previous === null ? null : r1(latest - previous),
      slope: r1(slope), trend: trendOf(slope),
      attendanceLatest, attendanceChange: r1(attendanceLatest - exams[0].attendance),
      topics, weakTopics,
      practiceAttempts: act?.practice_attempts ?? 0,
      practiceAverage: act?.avg_practice_score ?? null,
      classAverage: classAvg[subject] ?? 0,
      level: levelOf(average),
      needScore,
    };
  });

  const examCount = Math.max(...subjects.map((s) => s.exams.length));
  const overallByExam = Array.from({ length: examCount }, (_, i) => mean(subjects.filter((s) => s.exams[i]).map((s) => s.exams[i].score)));
  const overallSlope = slopeOf(overallByExam);
  const overall = r1(mean(subjects.map((s) => s.average)));
  const sorted = [...subjects].sort((a, b) => b.average - a.average);
  const strongest = sorted[0];
  const weakest = sorted.at(-1)!;
  const attendanceAverage = r1(mean(subjects.map((s) => s.attendanceLatest)));
  const topicsTotal = progress.length;
  const topicsCompleted = progress.filter((p) => p.status === "completed").length;

  // Risk indicators: every flag states the number and the rule that produced it.
  const flags: RiskFlag[] = [];
  if (overall < THRESHOLDS.overallAtRisk) flags.push({ code: "overall_low", severity: "high", message: `Overall score ${overall}% is below the ${THRESHOLDS.overallAtRisk}% support threshold.` });
  for (const s of subjects) {
    if (s.average < THRESHOLDS.subjectCritical) flags.push({ code: "subject_critical", severity: "high", subject: s.subject, message: `${s.subject} average ${s.average}% is below ${THRESHOLDS.subjectCritical}%.` });
    else if (s.average < THRESHOLDS.subjectWeak) flags.push({ code: "subject_weak", severity: "medium", subject: s.subject, message: `${s.subject} average ${s.average}% is below ${THRESHOLDS.subjectWeak}%.` });
    if (s.attendanceLatest < THRESHOLDS.attendanceCritical) flags.push({ code: "attendance_critical", severity: "high", subject: s.subject, message: `${s.subject} attendance ${s.attendanceLatest}% is below ${THRESHOLDS.attendanceCritical}%.` });
    else if (s.attendanceLatest < THRESHOLDS.attendance) flags.push({ code: "attendance_low", severity: "medium", subject: s.subject, message: `${s.subject} attendance ${s.attendanceLatest}% is below the ${THRESHOLDS.attendance}% requirement.` });
    if (s.trend === "declining") flags.push({ code: "declining", severity: s.exams[0].score - s.latest >= 15 ? "high" : "medium", subject: s.subject, message: `${s.subject} fell from ${s.exams[0].score}% to ${s.latest}% across ${s.exams.length} exams (${s.slope} points per exam).` });
    const pending = s.topics.filter((t) => t.status === "pending").length;
    if (s.weakTopics.length > 0 && s.practiceAttempts < 3) flags.push({ code: "low_practice", severity: "low", subject: s.subject, message: `Only ${s.practiceAttempts} practice attempts in ${s.subject} despite ${s.weakTopics.length} weak topic(s).` });
    if (pending >= 2) flags.push({ code: "topics_pending", severity: "low", subject: s.subject, message: `${pending} of ${s.topics.length} ${s.subject} topics are still pending.` });
  }
  const weight = { high: 3, medium: 2, low: 1 } as const;
  const score = flags.reduce((a, f) => a + weight[f.severity], 0);
  const level: Severity = flags.some((f) => f.severity === "high") || score >= 9 ? "high" : score >= 4 ? "medium" : "low";

  const priorities = [...subjects].sort((a, b) => b.needScore - a.needScore).filter((s) => s.level !== "Strong" || s.weakTopics.length > 0 || s.trend === "declining").map((s) => s.subject);

  const keyObservation =
    weakest.average < 60 || weakest.weakTopics.length > 0
      ? `${weakest.subject} is the weakest subject (${weakest.average}%)${weakest.weakTopics.length ? `, especially ${weakest.weakTopics.slice(0, 2).map((t) => t.topic).join(" and ")}` : ""}, and needs the most attention.`
      : `Performance is balanced; ${weakest.subject} (${weakest.average}%) is the lowest but still at a ${weakest.level.toLowerCase()} level.`;

  const overallTrend = trendOf(overallSlope);
  const improving = subjects.filter((s) => s.trend === "improving").map((s) => s.subject);
  const declining = subjects.filter((s) => s.trend === "declining").map((s) => s.subject);
  const progressSummary =
    `Overall score moved from ${r1(overallByExam[0])}% in ${subjects[0].exams[0].exam} to ${r1(overallByExam.at(-1)!)}% in ${subjects[0].exams.at(-1)!.exam} (${overallTrend}).` +
    (improving.length ? ` Improving: ${improving.join(", ")}.` : "") +
    (declining.length ? ` Declining: ${declining.join(", ")}.` : "");

  return {
    student, subjects, overall,
    overallLatest: r1(overallByExam.at(-1)!), overallFirst: r1(overallByExam[0]),
    overallPrevious: overallByExam.length > 1 ? r1(overallByExam.at(-2)!) : null,
    overallSlope: r1(overallSlope), overallTrend,
    strongest, weakest, attendanceAverage, topicsCompleted, topicsTotal,
    risk: { level, score, flags: flags.sort((a, b) => weight[b.severity] - weight[a.severity]) },
    priorities, keyObservation, progressSummary,
  };
}

export function analyzeAll(ds: Dataset): StudentAnalysis[] {
  const idx = indexDataset(ds);
  const classAvg = classSubjectAverages(ds, idx);
  return ds.students.map((s) => analyzeStudent(ds, s.id, idx, classAvg)).filter((x): x is StudentAnalysis => x !== null);
}

export function classSummary(all: StudentAnalysis[]) {
  const subjects = [...new Set(all.flatMap((a) => a.subjects.map((s) => s.subject)))];
  const perSubject = subjects.map((subject) => {
    const rows = all.map((a) => a.subjects.find((s) => s.subject === subject)).filter((x): x is SubjectAnalysis => !!x);
    return {
      subject,
      average: r1(mean(rows.map((r) => r.average))),
      latest: r1(mean(rows.map((r) => r.latest))),
      attendance: r1(mean(rows.map((r) => r.attendanceLatest))),
      critical: rows.filter((r) => r.level === "Critical").length,
      weakTopicCounts: Object.entries(rows.flatMap((r) => r.weakTopics.map((t) => t.topic)).reduce<Record<string, number>>((m, t) => ((m[t] = (m[t] ?? 0) + 1), m), {})).sort((a, b) => b[1] - a[1]),
    };
  });
  const examNames = all[0]?.subjects[0]?.exams.map((e) => e.exam) ?? [];
  const byExam = examNames.map((exam, i) => ({ exam, average: r1(mean(all.map((a) => mean(a.subjects.map((s) => s.exams[i]?.score ?? 0))))) }));
  const levelCounts = { Strong: 0, Good: 0, "Needs attention": 0, Critical: 0 } as Record<Level, number>;
  for (const a of all) levelCounts[levelOf(a.overall)]++;
  return {
    students: all.length,
    overall: r1(mean(all.map((a) => a.overall))),
    attendance: r1(mean(all.map((a) => a.attendanceAverage))),
    risk: { high: all.filter((a) => a.risk.level === "high").length, medium: all.filter((a) => a.risk.level === "medium").length, low: all.filter((a) => a.risk.level === "low").length },
    perSubject, byExam, levelCounts,
    needsAttention: all.filter((a) => a.risk.level === "high").sort((a, b) => b.risk.score - a.risk.score),
    improving: all.filter((a) => a.overallTrend === "improving").sort((a, b) => b.overallSlope - a.overallSlope),
    declining: all.filter((a) => a.overallTrend === "declining").sort((a, b) => a.overallSlope - b.overallSlope),
    lowAttendance: all.filter((a) => a.subjects.some((s) => s.attendanceLatest < THRESHOLDS.attendance)).sort((a, b) => a.attendanceAverage - b.attendanceAverage),
    additionalSupport: all.filter((a) => a.overall < THRESHOLDS.overallAtRisk).sort((a, b) => a.overall - b.overall),
  };
}
