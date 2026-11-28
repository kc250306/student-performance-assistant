export type Student = { id: string; name: string; course: string; semester: number; profile?: string | null };
export type Assessment = {
  student_id: string; subject: string; exam: string; assessment_date: string;
  internal_marks: number; internal_max: number; assignment_marks: number; assignment_max: number; attendance_pct: number;
};
export type TopicScore = { student_id: string; subject: string; topic: string; exam: string; assessment_date: string; score: number };
export type TopicProgress = { student_id: string; subject: string; topic: string; status: "completed" | "pending" };
export type StudyActivity = { student_id: string; subject: string; practice_attempts: number; avg_practice_score: number | null; last_activity: string | null };

export type Dataset = {
  source: "supabase" | "bundled";
  students: Student[];
  assessments: Assessment[];
  topicScores: TopicScore[];
  topicProgress: TopicProgress[];
  studyActivity: StudyActivity[];
};
