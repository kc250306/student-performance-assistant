import type { StudentAnalysis } from "./analysis";
import type { StudentRow } from "@/components/StudentTable";

export const toRow = (a: StudentAnalysis): StudentRow => ({
  id: a.student.id, name: a.student.name, overall: a.overall, latest: a.overallLatest, trend: a.overallTrend, slope: a.overallSlope,
  risk: a.risk.level, attendance: a.attendanceAverage, weakest: a.weakest.subject, weakestScore: a.weakest.average, level: a.weakest.level,
});
