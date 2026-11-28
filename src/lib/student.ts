import "server-only";
import { analyzeStudent } from "./analysis";
import { getDataset } from "./data";

export async function loadAnalysis(studentId: string) {
  const ds = await getDataset();
  return analyzeStudent(ds, studentId);
}
