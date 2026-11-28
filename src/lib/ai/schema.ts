import { z } from "zod";

export const InsightsSchema = z.object({
  summary: z.string().describe("2-3 sentence plain-language summary of the student's academic position, citing numbers."),
  learningGaps: z.array(z.object({
    subject: z.string(),
    topics: z.array(z.string()).describe("Weak topics from the evidence only. Empty if no topic data supports a gap."),
    severity: z.enum(["high", "medium", "low"]),
    reason: z.string().describe("Why this is a gap, in one or two sentences."),
    evidence: z.array(z.string()).describe("Facts copied from the evidence packet that support this gap, with their numbers."),
  })),
  recommendations: z.array(z.object({
    priority: z.number().int().describe("1 = most urgent"),
    subject: z.string(),
    issue: z.string(),
    topicsToRevise: z.array(z.string()),
    actions: z.array(z.string()).describe("3-6 concrete steps, e.g. 'Solve 15 practice questions on Mechanics'."),
    resources: z.array(z.string()).describe("Resource types and topics, e.g. 'Textbook chapter on Newton's laws'. No URLs."),
    practice: z.string(),
    revisionFrequency: z.string(),
    assessment: z.string(),
    expectedOutcome: z.string(),
    evidence: z.array(z.string()),
  })),
  studyPlan: z.array(z.object({
    day: z.enum(["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]),
    subject: z.string(),
    topic: z.string(),
    activity: z.string(),
    minutes: z.number().int(),
  })).describe("Weekly plan. Total minutes must not exceed the student's available hours x 60."),
  progressVerdict: z.object({
    status: z.enum(["improving", "stable", "declining", "mixed"]),
    explanation: z.string().describe("Whether the student is improving and whether previous effort (practice, completed topics) appears to be helping."),
  }),
  dataCaveats: z.array(z.string()).describe("Anything the data cannot tell us. Empty if none."),
});
export type Insights = z.infer<typeof InsightsSchema>;

export const QuizSchema = z.object({
  questions: z.array(z.object({
    topic: z.string(),
    difficulty: z.enum(["easy", "medium", "hard"]),
    question: z.string(),
    options: z.array(z.string()).describe("Exactly 4 options"),
    answerIndex: z.number().int().describe("0-based index of the correct option"),
    explanation: z.string(),
  })),
});
export type Quiz = z.infer<typeof QuizSchema>;

export type InsightRecord = {
  id: number | string;
  student_id: string;
  source: "claude" | "rules";
  model: string | null;
  language: string;
  hours_per_week: number;
  payload: Insights;
  created_at: string;
};

export type ReviewRecord = {
  id: number | string;
  student_id: string;
  insight_id: number | string | null;
  status: "approved" | "edited" | "rejected";
  faculty_note: string | null;
  reviewer: string | null;
  created_at: string;
};
