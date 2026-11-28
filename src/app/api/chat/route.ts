import { loadAnalysis } from "@/lib/student";
import { buildEvidence } from "@/lib/ai/evidence";
import { chatStream, claudeConfigured, describeError } from "@/lib/ai/claude";

export const maxDuration = 120;
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const b = await req.json().catch(() => ({}));
  const analysis = await loadAnalysis(String(b.studentId ?? ""));
  if (!analysis) return new Response("Student not found.", { status: 404 });
  if (!claudeConfigured()) {
    return new Response(
      `The AI chat needs an Anthropic API key (ANTHROPIC_API_KEY) on the server. Meanwhile, here is the computed summary: ${analysis.keyObservation} ${analysis.progressSummary}`,
    );
  }
  const messages = (Array.isArray(b.messages) ? b.messages : [])
    .filter((m: { role?: string; content?: string }) => (m.role === "user" || m.role === "assistant") && typeof m.content === "string" && m.content.trim())
    .slice(-12)
    .map((m: { role: "user" | "assistant"; content: string }) => ({ role: m.role, content: m.content.slice(0, 4000) }));
  if (!messages.length || messages[0].role !== "user") return new Response("Send a question first.", { status: 400 });

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      try {
        const s = chatStream(buildEvidence(analysis), messages);
        for await (const event of s) {
          if (event.type === "content_block_delta" && event.delta.type === "text_delta") controller.enqueue(encoder.encode(event.delta.text));
        }
      } catch (e) {
        controller.enqueue(encoder.encode(`\n[Error: ${describeError(e)}]`));
      } finally {
        controller.close();
      }
    },
  });
  return new Response(stream, { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" } });
}
