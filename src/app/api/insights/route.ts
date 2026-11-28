import { NextResponse } from "next/server";
import { loadAnalysis } from "@/lib/student";
import { buildEvidence } from "@/lib/ai/evidence";
import { rulesInsights } from "@/lib/ai/rules";
import { claudeConfigured, claudeInsights, describeError, MODEL } from "@/lib/ai/claude";
import { latestInsight, saveInsight } from "@/lib/store";

export const maxDuration = 300;
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const id = new URL(req.url).searchParams.get("studentId");
  if (!id) return NextResponse.json({ error: "studentId is required" }, { status: 400 });
  return NextResponse.json({ insight: await latestInsight(id) });
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const studentId = String(body.studentId ?? "");
  const hours = Math.min(40, Math.max(1, Number(body.hoursPerWeek) || 7));
  const language = String(body.language || "English").slice(0, 30);
  const engine = body.engine === "rules" ? "rules" : "auto";

  const analysis = await loadAnalysis(studentId);
  if (!analysis) return NextResponse.json({ error: "Student not found or has no assessment records." }, { status: 404 });

  let source: "claude" | "rules" = "rules";
  let warning: string | undefined;
  let payload;
  if (engine === "auto" && claudeConfigured()) {
    try {
      payload = await claudeInsights(buildEvidence(analysis), hours, language);
      source = "claude";
    } catch (e) {
      warning = `AI unavailable, used the rule-based engine instead. ${describeError(e)}`;
    }
  } else if (engine === "auto") {
    warning = "AI is not configured (no AI Gateway or Anthropic credentials), so the rule-based engine was used.";
  }
  payload ??= rulesInsights(analysis, hours);

  const insight = await saveInsight({
    student_id: studentId, source, model: source === "claude" ? MODEL : null,
    language: source === "claude" ? language : "English", hours_per_week: hours, payload,
  });
  return NextResponse.json({ insight, warning });
}
