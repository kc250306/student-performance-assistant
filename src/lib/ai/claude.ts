import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import type { Evidence } from "./evidence";
import { InsightsSchema, QuizSchema, type Insights, type Quiz } from "./schema";

export const MODEL = "claude-opus-5-5";

export function claudeConfigured() {
  return Boolean(process.env.ANTHROPIC_API_KEY);
}

let client: Anthropic | null = null;
function getClient() {
  if (!client) client = new Anthropic();
  return client;
}

const GROUNDING = `Grounding rules (strict):
- Use ONLY the facts in the evidence packet. Do not invent marks, topics, dates, attendance, or events.
- Every learning gap and recommendation must cite supporting facts, with their numbers, in its "evidence" field, copied from the packet.
- Only name topics that appear in the packet. If the data cannot support a conclusion, say so in dataCaveats instead of guessing.
- Resources are types of material for a named topic (textbook chapter, worked examples, video lecture, past papers). Never output URLs or specific book editions.
- Explain the reason behind each recommendation; do not simply label the student as weak. Be encouraging and specific.`;

const SYSTEM = `You are an academic mentor inside a student performance system used by students and faculty at an Indian college.
You receive an evidence packet that the system has already computed from the student's marks, attendance, topic scores, topic completion and practice activity.
Your job is to identify learning gaps, explain why they exist, and turn them into a personalised plan the student can follow.

${GROUNDING}

Output guidance:
- learningGaps: one entry per subject that genuinely needs work, ordered by severity. A strong subject with no weak topics is not a gap.
- recommendations: up to 3, priority 1 first, following the computed priority order unless the evidence clearly argues otherwise (say why).
- studyPlan: Monday to Sunday sessions of 30 to 60 minutes. The total minutes must be at or just under the student's available hours x 60. Give most time to priority subjects, keep strong subjects on light revision, and use Sunday for weekly review.
- progressVerdict: compare earlier and latest exams and say whether practice and completed topics appear to be helping.
- Faculty will review this output before it is treated as an academic decision.`;

/** Server-side refusal fallback: if the primary model declines, the API retries on a fallback model in the same call. */
const FALLBACK = { betas: ["server-side-fallback-2026-07-01" as const], fallbacks: "default" as const };

export async function claudeInsights(evidence: Evidence, hoursPerWeek: number, language: string): Promise<Insights> {
  const res = await getClient().beta.messages.parse({
    model: MODEL,
    max_tokens: 16000,
    ...FALLBACK,
    output_config: { effort: "medium", format: betaZodOutputFormat(InsightsSchema) },
    system: SYSTEM,
    messages: [{
      role: "user",
      content: `Available study time: ${hoursPerWeek} hours per week (${Math.round(hoursPerWeek * 60)} minutes).
Write all free-text fields in ${language}. Keep subject and topic names exactly as in the packet (in English), and keep day names in English.

<evidence>
${JSON.stringify(evidence, null, 2)}
</evidence>`,
    }],
  });
  if (res.stop_reason === "refusal") throw new Error("The model declined this request.");
  if (!res.parsed_output) throw new Error(`Claude returned no parseable output (stop_reason: ${res.stop_reason}).`);
  return res.parsed_output;
}

export async function claudeQuiz(evidence: Evidence, subject: string, topics: string[], count: number, language: string): Promise<Quiz> {
  const res = await getClient().beta.messages.parse({
    model: MODEL,
    max_tokens: 16000,
    ...FALLBACK,
    output_config: { effort: "low", format: betaZodOutputFormat(QuizSchema) },
    system: `You write short multiple-choice practice quizzes for undergraduate students. Questions must be accurate, unambiguous, and at the level of a B.Sc. semester 3 course. Each question has exactly 4 options and one correct answer.`,
    messages: [{
      role: "user",
      content: `Write ${count} questions for ${evidence.student.name} in ${subject}, covering these weak topics: ${topics.join(", ")}.
Their topic scores: ${evidence.subjects.find((s) => s.subject === subject)?.topics.join("; ") ?? "not available"}.
Start easier on the lowest-scoring topic and build up. Write questions, options and explanations in ${language}.`,
    }],
  });
  if (res.stop_reason === "refusal") throw new Error("The model declined this request.");
  if (!res.parsed_output) throw new Error("Claude returned no parseable quiz.");
  return res.parsed_output;
}

export function chatStream(evidence: Evidence, messages: { role: "user" | "assistant"; content: string }[]) {
  return getClient().beta.messages.stream({
    model: MODEL,
    max_tokens: 4000,
    ...FALLBACK,
    output_config: { effort: "low" },
    system: `You answer questions from a student or their teacher about this student's academic performance. Be concise (under 150 words unless asked for more), friendly and specific.

${GROUNDING}

If a question is unrelated to the student's studies, gently steer back. Answer in the language the user writes in.

<evidence>
${JSON.stringify(evidence)}
</evidence>`,
    messages,
  });
}

export function describeError(e: unknown): string {
  if (e instanceof Anthropic.AuthenticationError) return "The Anthropic API key is invalid.";
  if (e instanceof Anthropic.RateLimitError) return "The AI service is rate limited. Try again in a minute.";
  if (e instanceof Anthropic.APIError) return `AI service error (${e.status ?? "network"}): ${e.message}`;
  return e instanceof Error ? e.message : String(e);
}
