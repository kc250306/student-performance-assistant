import "server-only";
import { cache } from "react";
import bundled from "@/data/dataset.json";
import { getSupabase } from "./supabase";
import type { Assessment, Dataset, StudyActivity, Student, TopicProgress, TopicScore } from "./types";

async function fetchAll<T>(table: string): Promise<T[]> {
  const sb = getSupabase()!;
  const out: T[] = [];
  const page = 1000;
  for (let from = 0; ; from += page) {
    const { data, error } = await sb.from(table).select("*").range(from, from + page - 1);
    if (error) throw new Error(`${table}: ${error.message}`);
    out.push(...((data ?? []) as T[]));
    if (!data || data.length < page) break;
  }
  return out;
}

const num = <T extends Record<string, unknown>>(rows: T[], keys: (keyof T)[]) =>
  rows.map((r) => {
    const c = { ...r };
    for (const k of keys) if (c[k] !== null && c[k] !== undefined) (c as Record<string, unknown>)[k as string] = Number(c[k]);
    return c;
  });

/** Loads the full dataset from Supabase when configured, otherwise from the bundled sample. Cached per request. */
export const getDataset = cache(async (): Promise<Dataset> => {
  if (getSupabase()) {
    try {
      const [students, assessments, topicScores, topicProgress, studyActivity] = await Promise.all([
        fetchAll<Student>("students"),
        fetchAll<Assessment>("assessments"),
        fetchAll<TopicScore>("topic_scores"),
        fetchAll<TopicProgress>("topic_progress"),
        fetchAll<StudyActivity>("study_activity"),
      ]);
      if (students.length > 0) {
        return {
          source: "supabase",
          students: students.sort((a, b) => a.id.localeCompare(b.id)),
          assessments: num(assessments, ["internal_marks", "internal_max", "assignment_marks", "assignment_max", "attendance_pct"]),
          topicScores: num(topicScores, ["score"]),
          topicProgress,
          studyActivity: num(studyActivity, ["practice_attempts", "avg_practice_score"]),
        };
      }
    } catch (e) {
      console.error("Supabase load failed, falling back to bundled dataset:", e);
    }
  }
  const b = bundled as unknown as Omit<Dataset, "source">;
  return { source: "bundled", students: b.students, assessments: b.assessments, topicScores: b.topicScores, topicProgress: b.topicProgress, studyActivity: b.studyActivity };
});
