import { notFound } from "next/navigation";
import { loadAnalysis } from "@/lib/student";
import { claudeConfigured } from "@/lib/ai/claude";
import { latestInsight, listReviews } from "@/lib/store";
import AIPanel from "@/components/AIPanel";
import ChatBox from "@/components/ChatBox";
import QuizPanel from "@/components/QuizPanel";

export const dynamic = "force-dynamic";
export const metadata = { title: "Study plan" };

export default async function StudentPlan({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const a = await loadAnalysis(id);
  if (!a) notFound();
  const [insight, reviews] = await Promise.all([latestInsight(id), listReviews(id)]);
  const aiOn = claudeConfigured();
  return (
    <>
      <AIPanel studentId={id} initial={insight} initialReviews={reviews} aiEnabled={aiOn} />
      {aiOn ? (
        <div className="grid g2 section">
          <ChatBox studentId={id} name={a.student.name} />
          <QuizPanel studentId={id} subjects={a.subjects.map((s) => s.subject)} defaultSubject={a.priorities[0] ?? a.weakest.subject} />
        </div>
      ) : null}
    </>
  );
}
