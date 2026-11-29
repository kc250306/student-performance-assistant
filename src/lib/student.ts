import "server-only";
import { cache } from "react";
import { analyzeStudent } from "./analysis";
import { getDataset } from "./data";

/** One analysis per request, shared by the student layout and its sub-pages. */
export const loadAnalysis = cache(async (studentId: string) => {
  const ds = await getDataset();
  return analyzeStudent(ds, studentId);
});
