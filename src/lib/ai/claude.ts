import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { getVercelOidcToken } from "@vercel/oidc";
import type { Evidence } from "./evidence";
import { InsightsSchema, QuizSchema, type Insights, type Quiz } from "./schema";

/**
 * Claude is reached in one of two ways:
 * 1. Vercel AI Gateway (default on Vercel): authenticated with the project's OIDC token or AI_GATEWAY_API_KEY,
 *    billed against the team's AI Gateway credit. Model IDs are prefixed, e.g. "anthropic/claude-sonnet-5.5".
 * 2. Anthropic API directly, when ANTHROPIC_API_KEY is set.
 * It is off unless AI_ENABLED=1 or ANTHROPIC_API_KEY is set; otherwise the rule-based engine (rules.ts) is used.
 * The model and effort live in AI_MODEL / AI_EFFORT so they can be changed without code edits.
 */
const GATEWAY_URL = "https://ai-gateway.vercel.sh";
const direct = () => Boolean(process.env.ANTHROPIC_API_KEY);
export const MODEL = process.env.AI_MODEL || (direct() ? "claude-sonnet-5-5" : "anthropic/claude-sonnet-5.5");
type Effort = "low" | "medium" | "high" | "xhigh" | "max";
const EFFORT = (["low", "medium", "high", "xhigh", "max"].includes(process.env.AI_EFFORT ?? "") ? process.env.AI_EFFORT : "medium") as Effort;

/** The AI layer is opt-in: the rule-based engine is the default. Set AI_ENABLED=1 (gateway) or ANTHROPIC_API_KEY to turn Claude on. */
export function claudeConfigured() {
  if (process.env.AI_DISABLED === "1") return false;
  return direct() || process.env.AI_ENABLED === "1";
}

async function getClient(): Promise<Anthropic> {
  if (direct()) return new Anthropic();
  const apiKey = process.env.AI_GATEWAY_API_KEY || (await getVercelOidcToken());
  return new Anthropic({ apiKey, baseURL: GATEWAY_URL });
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

/** Runs a request with the configured effort; if the endpoint rejects the effort field, retries once without it. */
async function withEffort<T>(run: (effort: Effort | undefined) => Promise<T>): Promise<T> {
  try {
    return await run(EFFORT);
  } catch (e) {
    if (e instanceof Anthropic.BadRequestError && /effort|output_config/i.test(e.message)) {
      console.warn("Effort setting rejected, retrying without it:", e.message);
      return run(undefined);
    }
    throw e;
  }
}

export async function claudeInsights(evidence: Evidence, hoursPerWeek: number, language: string): Promise<Insights> {
  const client = await getClient();
  const res = await withEffort((effort) => client.messages.parse({
    model: MODEL,
    max_tokens: 16000,
    output_config: { ...(effort ? { effort } : {}), format: zodOutputFormat(InsightsSchema) },
    system: SYSTEM,
    messages: [{
      role: "user",
      content: `Available study time: ${hoursPerWeek} hours per week (${Math.round(hoursPerWeek * 60)} minutes).
Write all free-text fields in ${language}. Keep subject and topic names exactly as in the packet (in English), and keep day names in English.

<evidence>
${JSON.stringify(evidence, null, 2)}
</evidence>`,
    }],
  }));
  if (res.stop_reason === "refusal") throw new Error("The model declined this request.");
  if (!res.parsed_output) throw new Error(`Claude returned no parseable output (stop_reason: ${res.stop_reason}).`);
  return res.parsed_output;
}

export async function claudeQuiz(evidence: Evidence, subject: string, topics: string[], count: number, language: string): Promise<Quiz> {
  const client = await getClient();
  const res = await withEffort((effort) => client.messages.parse({
    model: MODEL,
    max_tokens: 16000,
    output_config: { ...(effort ? { effort: "low" as const } : {}), format: zodOutputFormat(QuizSchema) },
    system: `You write short multiple-choice practice quizzes for undergraduate students. Questions must be accurate, unambiguous, and at the level of a B.Sc. semester 3 course. Each question has exactly 4 options and one correct answer.`,
    messages: [{
      role: "user",
      content: `Write ${count} questions for ${evidence.student.name} in ${subject}, covering these weak topics: ${topics.join(", ")}.
Their topic scores: ${evidence.subjects.find((s) => s.subject === subject)?.topics.join("; ") ?? "not available"}.
Start easier on the lowest-scoring topic and build up. Write questions, options and explanations in ${language}.`,
    }],
  }));
  if (res.stop_reason === "refusal") throw new Error("The model declined this request.");
  if (!res.parsed_output) throw new Error("Claude returned no parseable quiz.");
  return res.parsed_output;
}

export async function chatStream(evidence: Evidence, messages: { role: "user" | "assistant"; content: string }[]) {
  const client = await getClient();
  return client.messages.stream({
    model: MODEL,
    max_tokens: 4000,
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
  if (e instanceof Anthropic.AuthenticationError) return "The AI service rejected the credentials.";
  if (e instanceof Anthropic.RateLimitError) return "The AI service is rate limited or the free credit is used up. Try again later.";
  if (e instanceof Anthropic.PermissionDeniedError) return `The AI service denied the request (credit or permission): ${e.message}`;
  if (e instanceof Anthropic.APIError) return `AI service error (${e.status ?? "network"}): ${e.message}`;
  return e instanceof Error ? e.message : String(e);
}

/** Small connectivity check for /api/ai-status. Result is cached for 10 minutes so the endpoint cannot burn credit. */
let statusCache: { at: number; value: { ok: boolean; model: string; detail: string } } | null = null;
export async function aiStatus() {
  if (statusCache && Date.now() - statusCache.at < 10 * 60_000) return { ...statusCache.value, cached: true };
  let value: { ok: boolean; model: string; detail: string };
  if (!claudeConfigured()) value = { ok: false, model: MODEL, detail: "AI is not configured." };
  else {
    try {
      const client = await getClient();
      const res = await client.messages.create({ model: MODEL, max_tokens: 300, output_config: { effort: "low" }, messages: [{ role: "user", content: "Reply with the single word: ready" }] });
      const text = res.content.map((b) => (b.type === "text" ? b.text : "")).join("").trim();
      value = { ok: true, model: res.model, detail: text.slice(0, 50) };
    } catch (e) {
      value = { ok: false, model: MODEL, detail: describeError(e) };
    }
  }
  statusCache = { at: Date.now(), value };
  return { ...value, cached: false };
}
