import { notFound } from "next/navigation";
import { loadAnalysis } from "@/lib/student";
import TopicExplorer from "@/components/TopicExplorer";

export const dynamic = "force-dynamic";
export const metadata = { title: "Topics" };

export default async function StudentTopics({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const a = await loadAnalysis(id);
  if (!a) notFound();
  const subjects = a.subjects.map((s) => ({ subject: s.subject, weak: s.weakTopics.length, topics: s.topics }));
  const start = [...a.subjects].sort((x, y) => y.weakTopics.length - x.weakTopics.length || x.average - y.average)[0].subject;
  return <TopicExplorer subjects={subjects} initial={start} />;
}
