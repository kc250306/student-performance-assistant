import { NextResponse } from "next/server";
import { loadAnalysis } from "@/lib/student";
import { buildEvidence } from "@/lib/ai/evidence";
import { claudeConfigured, claudeQuiz, describeError } from "@/lib/ai/claude";

export const maxDuration = 120;
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const b = await req.json().catch(() => ({}));
  const analysis = await loadAnalysis(String(b.studentId ?? ""));
  if (!analysis) return NextResponse.json({ error: "Student not found." }, { status: 404 });
  const subject = analysis.subjects.find((s) => s.subject === b.subject) ?? analysis.subjects.find((s) => s.subject === analysis.priorities[0]) ?? analysis.weakest;
  const topics = (subject.weakTopics.length ? subject.weakTopics : [...subject.topics].sort((x, y) => x.average - y.average).slice(0, 2)).map((t) => t.topic);
  if (!claudeConfigured()) return NextResponse.json({ error: "Quiz generation needs the AI layer (Vercel AI Gateway or an Anthropic key) to be configured.", subject: subject.subject, topics }, { status: 503 });
  try {
    const quiz = await claudeQuiz(buildEvidence(analysis), subject.subject, topics, Math.min(10, Math.max(3, Number(b.count) || 5)), String(b.language || "English").slice(0, 30));
    return NextResponse.json({ subject: subject.subject, topics, quiz });
  } catch (e) {
    return NextResponse.json({ error: describeError(e) }, { status: 502 });
  }
}
